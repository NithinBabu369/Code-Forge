
import { Terminal, Eye, RefreshCw } from "lucide-react";

interface OutputPaneProps {
  stdin: string;
  onStdinChange: (value: string) => void;
  output: string;
  error: string;
  preview: string;
  activeTab: "output" | "preview";
  onTabChange: (tab: "output" | "preview") => void;
  executionTime: number | null;
  status: string;
}

export default function OutputPane({
  stdin,
  onStdinChange,
  output,
  error,
  preview,
  activeTab,
  onTabChange,
  executionTime,
  status,
}: OutputPaneProps) {
  return (
    <section className="flex h-full min-h-0 flex-col bg-zinc-950">

      {/* Panel header */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4">

        <div className="flex h-full items-center gap-5">

          <button
            onClick={() => onTabChange("output")}
            className={`flex h-full items-center gap-2 border-b-2 text-sm ${
              activeTab === "output"
                ? "border-indigo-500 text-white"
                : "border-transparent text-zinc-400"
            }`}
          >
            <Terminal size={15} />
            Console
          </button>

          <button
            onClick={() => onTabChange("preview")}
            className={`flex h-full items-center gap-2 border-b-2 text-sm ${
              activeTab === "preview"
                ? "border-indigo-500 text-white"
                : "border-transparent text-zinc-400"
            }`}
          >
            <Eye size={15} />
            Preview
          </button>

        </div>

        {executionTime !== null && (
          <span className="text-xs text-zinc-500">
            {executionTime.toFixed(3)} s
          </span>
        )}

      </div>

      {activeTab === "output" ? (

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-4">

          {/* Standard input */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Standard Input (STDIN)
            </label>

            <textarea
              value={stdin}
              onChange={(event) => onStdinChange(event.target.value)}
              placeholder="Enter input for your program..."
              className="h-20 w-full resize-y rounded-lg border border-zinc-800 bg-zinc-900 p-3 font-mono text-sm text-zinc-200 outline-none focus:border-indigo-500"
            />
          </div>

          {/* Program output */}
          <div className="min-h-0 flex-1">

            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Standard Output (STDOUT)
              </label>

              <span className={`text-xs ${
                status === "success"
                  ? "text-emerald-400"
                  : status === "error"
                  ? "text-red-400"
                  : "text-zinc-500"
              }`}>
                {status === "success"
                  ? "Success"
                  : status === "error"
                  ? "Error"
                  : status === "running"
                  ? "Running..."
                  : "Ready"}
              </span>
            </div>

            <pre className="min-h-24 whitespace-pre-wrap break-words rounded-lg border border-zinc-800 bg-zinc-900 p-3 font-mono text-sm text-emerald-300">
              {output || "Program output will appear here..."}
            </pre>

            {error && (
              <div className="mt-3">
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-red-400">
                  Standard Error (STDERR)
                </label>

                <pre className="whitespace-pre-wrap break-words rounded-lg border border-red-900/50 bg-red-950/20 p-3 font-mono text-sm text-red-300">
                  {error}
                </pre>
              </div>
            )}

          </div>

        </div>

      ) : (

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2">
            <span className="text-xs text-zinc-400">
              Browser preview
            </span>

            <RefreshCw size={14} className="text-zinc-500" />
          </div>

          <iframe
            title="CodeForge web preview"
            srcDoc={preview || "<p>Run your HTML project to see its preview.</p>"}
            sandbox="allow-scripts"
            className="min-h-0 flex-1 bg-white"
          />
        </div>

      )}

    </section>
  );
}
