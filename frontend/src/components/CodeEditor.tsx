
import Editor from "@monaco-editor/react";

interface CodeEditorProps {
  filename: string;
  value: string;
  onChange: (value: string) => void;
}

function getEditorLanguage(filename: string): string {
  const extension = filename.split(".").pop()?.toLowerCase();

  const languages: Record<string, string> = {
    py: "python",
    cpp: "cpp",
    h: "cpp",
    hpp: "cpp",
    java: "java",
    html: "html",
    css: "css",
    js: "javascript",
  };

  return languages[extension ?? ""] ?? "plaintext";
}

export default function CodeEditor({
  filename,
  value,
  onChange,
}: CodeEditorProps) {
  return (
    <div className="h-full w-full overflow-hidden">
      <Editor
        height="100%"
        language={getEditorLanguage(filename)}
        value={value}
        onChange={(newValue) => onChange(newValue ?? "")}
        theme="vs-dark"
        options={{
          fontSize: 14,
          fontFamily: "Consolas, 'Courier New', monospace",
          minimap: { enabled: false },
          automaticLayout: true,
          scrollBeyondLastLine: false,
          wordWrap: "on",
          tabSize: 4,
          padding: {
            top: 18,
            bottom: 18,
          },
          lineNumbers: "on",
          roundedSelection: false,
          cursorBlinking: "smooth",
          smoothScrolling: true,
          suggestOnTriggerCharacters: true,
          quickSuggestions: true,
        }}
      />
    </div>
  );
}
