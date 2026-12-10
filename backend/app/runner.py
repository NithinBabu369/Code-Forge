
import os
import subprocess
import tempfile
import threading
import time
import uuid

from pathlib import Path


# --------------------------------------------------
# DOCKER CONFIGURATION
# --------------------------------------------------

DOCKER_IMAGES = {
    "python": "codeforge-python:1.0",
    "cpp": "codeforge-cpp:1.0",
    "java": "codeforge-java:1.0",
}

EXECUTION_TIMEOUT = 5

MAX_OUTPUT_SIZE = 100_000

COMPILE_ERROR_CODE = 100


# --------------------------------------------------
# EXECUTION COMMANDS
# --------------------------------------------------

EXECUTION_COMMANDS = {
    "python": [
        "python",
        "/workspace/main.py",
    ],

    "cpp": [
        "sh",
        "-c",
        "if ! g++ -O2 -pipe /workspace/*.cpp -o /tmp/program; "
        "then exit 100; fi; "
        "exec /tmp/program",
    ],

    "java": [
        "sh",
        "-c",
        "mkdir -p /tmp/classes && "
        "if ! javac -d /tmp/classes /workspace/*.java; "
        "then exit 100; fi; "
        "exec java -cp /tmp/classes Main",
    ],
}


class CodeRunner:

    def __init__(self):
        self.docker_command = "docker"

    # --------------------------------------------------
    # READ OUTPUT
    # --------------------------------------------------

    def _read_output(self, stream, output_buffer, truncated):

        while True:
            chunk = stream.read(4096)

            if not chunk:
                break

            remaining = MAX_OUTPUT_SIZE - len(output_buffer)

            if remaining > 0:
                output_buffer.extend(chunk[:remaining])

            if len(chunk) > remaining:
                truncated[0] = True

    # --------------------------------------------------
    # FORMAT RESPONSE
    # --------------------------------------------------

    def _response(
        self,
        status,
        stdout="",
        stderr="",
        execution_time=0.0,
        message="",
    ):

        return {
            "status": status,
            "stdout": stdout,
            "stderr": stderr,
            "execution_time": execution_time,
            "message": message,
        }

    # --------------------------------------------------
    # EXECUTE CODE
    # --------------------------------------------------

    def execute(self, language, files, stdin=""):

        start_time = time.perf_counter()

        if language not in DOCKER_IMAGES:
            return self._response(
                status="error",
                stderr="Unsupported programming language.",
                message="Unsupported language.",
            )

        container_name = f"codeforge-job-{uuid.uuid4().hex}"

        try:

            with tempfile.TemporaryDirectory(
                prefix="codeforge-"
            ) as temp_dir:

                workspace = Path(temp_dir).resolve()

                # Create source files.
                for filename, content in files.items():

                    file_path = workspace / filename

                    file_path.write_text(
                        content,
                        encoding="utf-8",
                    )

                    # Allow the non-root container user to read files.
                    os.chmod(file_path, 0o644)

                # Allow traversal of the mounted workspace.
                os.chmod(workspace, 0o755)

                docker_workspace = workspace.as_posix()

                volume_mount = (
                    f"type=bind,source={docker_workspace},"
                    "target=/workspace,readonly"
                )

                # --------------------------------------------------
                # DOCKER COMMAND
                # --------------------------------------------------

                command = [
                    self.docker_command,
                    "run",
                    "--rm",
                    "-i",
                    "--name",
                    container_name,

                    "--network",
                    "none",

                    "--memory=256m",
                    "--memory-swap=256m",
                    "--cpus=0.5",
                    "--pids-limit=64",

                    "--read-only",
                    "--cap-drop=ALL",
                    "--security-opt=no-new-privileges",
                    "--user=10001:10001",

                    "--tmpfs",
                    "/tmp:rw,exec,nosuid,size=64m,uid=10001,gid=10001,mode=1777",

                    "--ulimit",
                    "nofile=64:64",

                    "--ulimit",
                    "core=0",

                    "--mount",
                    volume_mount,

                    DOCKER_IMAGES[language],
                ]

                command.extend(EXECUTION_COMMANDS[language])

                # --------------------------------------------------
                # START CONTAINER
                # --------------------------------------------------

                process = subprocess.Popen(
                    command,
                    stdin=subprocess.PIPE,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                    shell=False,
                )

                stdout_buffer = bytearray()
                stderr_buffer = bytearray()

                stdout_truncated = [False]
                stderr_truncated = [False]

                # Read both streams simultaneously.
                stdout_thread = threading.Thread(
                    target=self._read_output,
                    args=(
                        process.stdout,
                        stdout_buffer,
                        stdout_truncated,
                    ),
                )

                stderr_thread = threading.Thread(
                    target=self._read_output,
                    args=(
                        process.stderr,
                        stderr_buffer,
                        stderr_truncated,
                    ),
                )

                stdout_thread.start()
                stderr_thread.start()

                # --------------------------------------------------
                # SEND STANDARD INPUT
                # --------------------------------------------------

                try:
                    process.stdin.write(stdin.encode("utf-8"))
                    process.stdin.flush()

                except (BrokenPipeError, OSError):
                    pass

                finally:
                    try:
                        process.stdin.close()
                    except OSError:
                        pass

                # --------------------------------------------------
                # EXECUTION TIMEOUT
                # --------------------------------------------------

                timed_out = False

                try:
                    process.wait(timeout=EXECUTION_TIMEOUT)

                except subprocess.TimeoutExpired:

                    timed_out = True

                    process.kill()
                    process.wait()

                # Wait for output readers.
                stdout_thread.join()
                stderr_thread.join()

                execution_time = round(
                    time.perf_counter() - start_time,
                    3,
                )

                stdout = stdout_buffer.decode(
                    "utf-8",
                    errors="replace",
                )

                stderr = stderr_buffer.decode(
                    "utf-8",
                    errors="replace",
                )

                # --------------------------------------------------
                # OUTPUT LIMIT
                # --------------------------------------------------

                if stdout_truncated[0]:
                    stdout += (
                        "\n[Output truncated: 100 KB limit reached]"
                    )

                if stderr_truncated[0]:
                    stderr += (
                        "\n[Error output truncated: 100 KB limit reached]"
                    )

                # --------------------------------------------------
                # HANDLE TIMEOUT
                # --------------------------------------------------

                if timed_out:
                    return self._response(
                        status="error",
                        stdout=stdout,
                        stderr=stderr,
                        execution_time=execution_time,
                        message="Execution timed out after 5 seconds.",
                    )

                # --------------------------------------------------
                # HANDLE COMPILATION ERRORS
                # --------------------------------------------------

                if (
                    language in {"cpp", "java"}
                    and process.returncode == COMPILE_ERROR_CODE
                ):

                    return self._response(
                        status="error",
                        stdout=stdout,
                        stderr=stderr,
                        execution_time=execution_time,
                        message="Compilation failed. Check your source code.",
                    )

                # --------------------------------------------------
                # HANDLE DOCKER ERRORS
                # --------------------------------------------------

                if process.returncode in {125, 126, 127}:

                    return self._response(
                        status="error",
                        stdout=stdout,
                        stderr=stderr,
                        execution_time=execution_time,
                        message="Docker execution failed or could not start.",
                    )

                # --------------------------------------------------
                # HANDLE SUCCESS AND RUNTIME ERRORS
                # --------------------------------------------------

                if process.returncode == 0:

                    return self._response(
                        status="success",
                        stdout=stdout,
                        stderr=stderr,
                        execution_time=execution_time,
                        message="Program executed successfully.",
                    )

                return self._response(
                    status="error",
                    stdout=stdout,
                    stderr=stderr,
                    execution_time=execution_time,
                    message=(
                        f"Program exited with code {process.returncode}."
                    ),
                )

        # --------------------------------------------------
        # HANDLE DOCKER NOT FOUND
        # --------------------------------------------------

        except FileNotFoundError:

            return self._response(
                status="error",
                stderr="Docker was not found. Check Docker Desktop.",
                execution_time=round(
                    time.perf_counter() - start_time,
                    3,
                ),
                message="Docker unavailable.",
            )

        # --------------------------------------------------
        # HANDLE OTHER ERRORS
        # --------------------------------------------------

        except Exception:

            return self._response(
                status="error",
                stderr="An internal execution error occurred.",
                execution_time=round(
                    time.perf_counter() - start_time,
                    3,
                ),
                message="Execution system error.",
            )

        finally:

            # Remove any container that remains.
            try:
                subprocess.run(
                    [
                        self.docker_command,
                        "rm",
                        "-f",
                        container_name,
                    ],
                    capture_output=True,
                    timeout=5,
                    check=False,
                )

            except Exception:
                pass


# --------------------------------------------------
# REUSABLE RUNNER
# --------------------------------------------------

code_runner = CodeRunner()
