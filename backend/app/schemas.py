
import re
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


# Supported languages
SupportedLanguage = Literal["python", "cpp", "java"]


# --------------------------------------------------
# CODE EXECUTION REQUEST
# --------------------------------------------------

class ExecuteRequest(BaseModel):
    language: SupportedLanguage

    files: dict[str, str] = Field(
        ...,
        description="Source code files",
    )

    stdin: str = Field(
        default="",
        max_length=10_000,
        description="Input provided to the program",
    )

    @field_validator("files")
    @classmethod
    def validate_files(cls, files):
        if not files:
            raise ValueError("At least one source file is required.")

        if len(files) > 10:
            raise ValueError("Maximum 10 files are allowed.")

        total_size = 0

        for filename, content in files.items():
            if (
                not filename
                or filename in {".", ".."}
                or "/" in filename
                or "\\" in filename
                or "\x00" in filename
            ):
                raise ValueError(f"Invalid filename: {filename}")

            if not re.fullmatch(r"[A-Za-z0-9_.-]{1,100}", filename):
                raise ValueError(f"Invalid filename: {filename}")

            if not isinstance(content, str):
                raise ValueError(f"Invalid content in {filename}")

            file_size = len(content.encode("utf-8"))

            if file_size > 50_000:
                raise ValueError(f"{filename} exceeds the 50 KB file limit.")

            total_size += file_size

        if total_size > 200_000:
            raise ValueError("Total source code exceeds 200 KB.")

        return files

    @model_validator(mode="after")
    def validate_main_file(self):
        required_files = {
            "python": "main.py",
            "cpp": "main.cpp",
            "java": "Main.java",
        }

        allowed_extensions = {
            "python": {".py"},
            "cpp": {".cpp", ".h", ".hpp"},
            "java": {".java"},
        }

        expected_file = required_files[self.language]

        if expected_file not in self.files:
            raise ValueError(
                f"The main file for {self.language} must be named {expected_file}."
            )

        for filename in self.files:
            extension = (
                "." + filename.rsplit(".", 1)[-1]
                if "." in filename else ""
            )

            if extension not in allowed_extensions[self.language]:
                raise ValueError(
                    f"File {filename} is not supported for {self.language}."
                )

        return self


# --------------------------------------------------
# CODE EXECUTION RESPONSE
# --------------------------------------------------

class ExecuteResponse(BaseModel):
    status: Literal["success", "error"]

    stdout: str = ""

    stderr: str = ""

    execution_time: float = 0.0

    message: str = ""


# --------------------------------------------------
# SNIPPET CREATION REQUEST
# --------------------------------------------------

class SnippetCreateRequest(BaseModel):
    language: Literal["python", "cpp", "java", "html"]

    title: str = Field(
        default="Untitled",
        max_length=120,
    )

    files: dict[str, str]

    stdin: str = Field(
        default="",
        max_length=10_000,
    )

    @field_validator("title")
    @classmethod
    def validate_title(cls, title):
        title = title.strip()

        if not title:
            raise ValueError("Title cannot be empty.")

        return title

    @field_validator("files")
    @classmethod
    def validate_files(cls, files):
        if not files:
            raise ValueError("At least one file is required.")

        if len(files) > 10:
            raise ValueError("Maximum 10 files are allowed.")

        total_size = 0

        for filename, content in files.items():
            if (
                not filename
                or filename in {".", ".."}
                or "/" in filename
                or "\\" in filename
                or "\x00" in filename
            ):
                raise ValueError(f"Invalid filename: {filename}")

            if not re.fullmatch(r"[A-Za-z0-9_.-]{1,100}", filename):
                raise ValueError(f"Invalid filename: {filename}")

            if not isinstance(content, str):
                raise ValueError(f"Invalid content in {filename}")

            file_size = len(content.encode("utf-8"))

            if file_size > 50_000:
                raise ValueError(f"{filename} exceeds 50 KB.")

            total_size += file_size

        if total_size > 200_000:
            raise ValueError("Total source code exceeds 200 KB.")

        return files

    @model_validator(mode="after")
    def validate_main_file(self):
        required_files = {
            "python": "main.py",
            "cpp": "main.cpp",
            "java": "Main.java",
            "html": "index.html",
        }

        allowed_extensions = {
            "python": {".py"},
            "cpp": {".cpp", ".h", ".hpp"},
            "java": {".java"},
            "html": {".html", ".css", ".js"},
        }

        expected_file = required_files[self.language]

        if expected_file not in self.files:
            raise ValueError(
                f"The main file must be named {expected_file}."
            )

        for filename in self.files:
            extension = (
                "." + filename.rsplit(".", 1)[-1]
                if "." in filename else ""
            )

            if extension not in allowed_extensions[self.language]:
                raise ValueError(
                    f"File {filename} is not supported for {self.language}."
                )

        return self


# --------------------------------------------------
# SNIPPET RESPONSE
# --------------------------------------------------

class SnippetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID

    slug: str

    language: str

    title: str

    files: dict[str, str]

    stdin: str

    created_at: datetime

    updated_at: datetime
