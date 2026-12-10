
import { FileCode, FileJson, Globe, Plus } from "lucide-react";

export interface CodeFile {
  name: string;
  content: string;
}

interface FileTabsProps {
  files: CodeFile[];
  activeFile: string;
  onSelect: (filename: string) => void;
  onAddFile: () => void;
}

function getFileIcon(filename: string) {
  if (filename.endsWith(".py")) {
    return <FileCode size={15} className="text-yellow-400" />;
  }

  if (filename.endsWith(".cpp") || filename.endsWith(".java")) {
    return <FileCode size={15} className="text-blue-400" />;
  }

  if (filename.endsWith(".html")) {
    return <Globe size={15} className="text-orange-400" />;
  }

  if (filename.endsWith(".json")) {
    return <FileJson size={15} className="text-yellow-400" />;
  }

  return <FileCode size={15} className="text-zinc-400" />;
}

export default function FileTabs({
  files,
  activeFile,
  onSelect,
  onAddFile,
}: FileTabsProps) {
  return (
    <div className="flex h-11 items-center overflow-x-auto border-b border-zinc-800 bg-zinc-900">
      {files.map((file) => (
        <button
          key={file.name}
          onClick={() => onSelect(file.name)}
          className={`flex h-full shrink-0 items-center gap-2 border-r border-zinc-800 px-4 text-sm transition ${
            activeFile === file.name
              ? "border-t-2 border-t-indigo-500 bg-zinc-950 text-white"
              : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
          }`}
        >
          {getFileIcon(file.name)}
          {file.name}
        </button>
      ))}

      <button
        onClick={onAddFile}
        title="Add file"
        className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-white"
      >
        <Plus size={17} />
      </button>
    </div>
  );
}
