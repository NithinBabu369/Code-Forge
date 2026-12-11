
import { useEffect, useState } from "react";

import { API_BASE_URL } from "./services/api";

import {
  Code2,
  Play,
  ChevronDown,
  Loader2,
  Terminal,
  Save,
  Copy,
  Check,
} from "lucide-react";

import CodeEditor from "./components/CodeEditor";

import FileTabs, {
  type CodeFile,
} from "./components/FileTabs";

import OutputPane from "./components/OutputPane";

import {
  saveSnippet,
  loadSnippet,
} from "./services/snippetService";


type Language = "python" | "cpp" | "java" | "html";

type OutputTab = "output" | "preview";


const TEMPLATES: Record<Language, CodeFile[]> = {
  python: [
    {
      name: "main.py",
      content: `name = input("Enter your name: ")
print(f"Hello, {name}!")`,
    },
  ],

  cpp: [
    {
      name: "main.cpp",
      content: `#include <iostream>
using namespace std;

int main() {
    string name;
    cout << "Enter your name: ";
    cin >> name;

    cout << "Hello, " << name << "!" << endl;

    return 0;
}`,
    },
  ],

  java: [
    {
      name: "Main.java",
      content: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);

        System.out.print("Enter your name: ");
        String name = scanner.nextLine();

        System.out.println("Hello, " + name + "!");

        scanner.close();
    }
}`,
    },
  ],

  html: [
    {
      name: "index.html",
      content: `<h1>Welcome to CodeForge!</h1>
<p>This is your HTML project.</p>
<button id="helloButton">Click Me</button>`,
    },
    {
      name: "styles.css",
      content: `body {
    font-family: Arial, sans-serif;
    padding: 30px;
    background: #f4f4f5;
}

h1 {
    color: #4f46e5;
}

button {
    padding: 10px 18px;
    background: #4f46e5;
    color: white;
    border: none;
    border-radius: 6px;
    cursor: pointer;
}`,
    },
    {
      name: "script.js",
      content: `document
    .getElementById("helloButton")
    .addEventListener("click", () => {
        alert("Hello from CodeForge!");
    });`,
    },
  ],
};


// Convert HTML, CSS and JavaScript files into a browser preview.
function buildPreviewDocument(projectFiles: CodeFile[]) {
  const html =
    projectFiles.find((file) => file.name === "index.html")?.content ?? "";

  const css =
    projectFiles.find((file) => file.name.endsWith(".css"))?.content ?? "";

  const js =
    projectFiles.find((file) => file.name.endsWith(".js"))?.content ?? "";

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>${css}</style>
      </head>
      <body>
        ${html}
        <script>${js.replace(/<\/script/gi, "<\\/script")}<\/script>
      </body>
    </html>
  `;
}


function App() {

  const [language, setLanguage] = useState<Language>("python");

  const [files, setFiles] = useState<CodeFile[]>(
    TEMPLATES.python.map((file) => ({ ...file }))
  );

  const [activeFile, setActiveFile] = useState("main.py");

  const [stdin, setStdin] = useState("Nithin");

  const [output, setOutput] = useState("");

  const [error, setError] = useState("");

  const [preview, setPreview] = useState("");

  const [activeTab, setActiveTab] = useState<OutputTab>("output");

  const [running, setRunning] = useState(false);

  const [status, setStatus] = useState("ready");

  const [executionTime, setExecutionTime] = useState<number | null>(null);


  // Snippet-related state.

  const [snippetTitle, setSnippetTitle] = useState("Untitled");

  const [saving, setSaving] = useState(false);

  const [loadingSnippet, setLoadingSnippet] = useState(false);

  const [snippetSlug, setSnippetSlug] = useState("");

  const [shareUrl, setShareUrl] = useState("");

  const [saveMessage, setSaveMessage] = useState("");

  const [snippetError, setSnippetError] = useState("");

  const [copied, setCopied] = useState(false);


  // Get the currently selected file.

  const currentFile = files.find(
    (file) => file.name === activeFile
  );


  // Update source code when the user types.

  const updateFileContent = (newContent: string) => {

    setFiles((previousFiles) =>
      previousFiles.map((file) =>
        file.name === activeFile
          ? { ...file, content: newContent }
          : file
      )
    );

  };


  // Switch programming language.

  const changeLanguage = (newLanguage: Language) => {

    setLanguage(newLanguage);

    const newFiles = TEMPLATES[newLanguage].map(
      (file) => ({ ...file })
    );

    setFiles(newFiles);

    setActiveFile(newFiles[0].name);

    setOutput("");
    setError("");
    setPreview("");
    setExecutionTime(null);
    setStatus("ready");

    setActiveTab(newLanguage === "html" ? "preview" : "output");

    setSnippetTitle("Untitled");
    setSnippetSlug("");
    setShareUrl("");
    setSaveMessage("");
    setSnippetError("");

  };


  // Add a new file to the current project.

  const addFile = () => {

    const extension = {
      python: ".py",
      cpp: ".cpp",
      java: ".java",
      html: ".html",
    }[language];

    const filename = window.prompt(
      `Enter a filename (must end with ${extension}):`
    );

    if (!filename) return;

    const trimmedName = filename.trim();

    const validName = /^[A-Za-z0-9_.-]{1,100}$/.test(trimmedName);

    if (!validName || !trimmedName.endsWith(extension)) {
      window.alert(`Please enter a valid ${extension} filename.`);
      return;
    }

    if (files.some((file) => file.name === trimmedName)) {
      window.alert("A file with this name already exists.");
      return;
    }

    if (files.length >= 10) {
      window.alert("Maximum 10 files are allowed.");
      return;
    }

    const newFile = {
      name: trimmedName,
      content: "",
    };

    setFiles((previousFiles) => [...previousFiles, newFile]);

    setActiveFile(trimmedName);
  };


  // Create a browser preview for HTML projects.

  const runWebPreview = () => {

    const previewDocument = buildPreviewDocument(files);

    setPreview(previewDocument);
    setOutput("Web preview updated successfully.");
    setError("");
    setExecutionTime(null);
    setStatus("success");
    setActiveTab("preview");

  };


  // Send code to the FastAPI backend.

  const runCode = async () => {

    if (running) return;

    if (language === "html") {
      runWebPreview();
      return;
    }

    setRunning(true);
    setStatus("running");

    setOutput("");
    setError("");
    setExecutionTime(null);

    try {

      const filesObject = Object.fromEntries(
        files.map((file) => [file.name, file.content])
      );

      const response = await fetch(
        `${API_BASE_URL}/execute`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            language,
            files: filesObject,
            stdin,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail ?? data)
        );
      }

      setOutput(data.stdout ?? "");
      setError(data.stderr ?? "");
      setExecutionTime(data.execution_time ?? null);
      setStatus(data.status ?? "error");

    } catch (err) {

      setStatus("error");

      setError(
        err instanceof Error
          ? err.message
          : "Unable to communicate with the backend."
      );

    } finally {

      setRunning(false);
      setActiveTab("output");

    }

  };


  // Save the current project to PostgreSQL.

  const handleSaveSnippet = async () => {

    if (saving) return;

    setSaving(true);
    setSaveMessage("");
    setSnippetError("");

    try {

      const filesObject = Object.fromEntries(
        files.map((file) => [file.name, file.content])
      );

      const savedSnippet = await saveSnippet({
        language,
        title: snippetTitle,
        files: filesObject,
        stdin,
      });

      const newUrl = `${window.location.origin}/snippet/${savedSnippet.slug}`;

      setSnippetSlug(savedSnippet.slug);
      setShareUrl(newUrl);

      // Update the browser URL without refreshing the page.
      window.history.pushState({}, "", `/snippet/${savedSnippet.slug}`);

      setSaveMessage("Snippet saved successfully!");

    } catch (err) {

      setSnippetError(
        err instanceof Error
          ? err.message
          : "Unable to save snippet."
      );

    } finally {

      setSaving(false);

    }

  };


  // Copy the shareable snippet URL.

  const handleCopyLink = async () => {

    if (!shareUrl) return;

    try {

      await navigator.clipboard.writeText(shareUrl);

      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 2000);

    } catch {

      setSnippetError("Unable to copy the link. Please copy the URL manually.");

    }

  };


  // Automatically load a snippet when its URL is opened.

  useEffect(() => {

    const match = window.location.pathname.match(
      /^\/snippet\/([A-Za-z0-9_-]+)\/?$/
    );

    if (!match) return;

    const slug = match[1];

    let cancelled = false;

    const fetchSnippet = async () => {

      setLoadingSnippet(true);
      setSnippetError("");

      try {

        const snippet = await loadSnippet(slug);

        if (cancelled) return;

        const supportedLanguages: Language[] = [
          "python",
          "cpp",
          "java",
          "html",
        ];

        if (!supportedLanguages.includes(snippet.language as Language)) {
          throw new Error("This snippet uses an unsupported language.");
        }

        const loadedLanguage = snippet.language as Language;

        const loadedFiles: CodeFile[] = Object.entries(
          snippet.files
        ).map(([name, content]) => ({
          name,
          content,
        }));

        if (loadedFiles.length === 0) {
          throw new Error("This snippet does not contain any files.");
        }

        setLanguage(loadedLanguage);

        setFiles(loadedFiles);

        setActiveFile(loadedFiles[0].name);

        setStdin(snippet.stdin ?? "");

        setSnippetTitle(snippet.title);

        setSnippetSlug(snippet.slug);

        setShareUrl(window.location.href);

        setOutput(`Successfully loaded: ${snippet.title}`);

        setError("");

        setStatus("ready");

        setExecutionTime(null);

        if (loadedLanguage === "html") {

          setPreview(buildPreviewDocument(loadedFiles));

          setActiveTab("preview");

        } else {

          setPreview("");

          setActiveTab("output");

        }

      } catch (err) {

        if (cancelled) return;

        setSnippetError(
          err instanceof Error
            ? err.message
            : "Unable to load snippet."
        );

      } finally {

        if (!cancelled) {
          setLoadingSnippet(false);
        }

      }

    };

    fetchSnippet();

    return () => {
      cancelled = true;
    };

  }, []);


  return (

    <div className="flex h-screen flex-col overflow-hidden bg-zinc-950 text-white">

      {/* TOP NAVIGATION */}

      <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900 px-5 py-2">

        <div className="flex items-center gap-3">

          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600">
            <Code2 size={22} />
          </div>

          <div>
            <h1 className="text-lg font-bold tracking-tight">
              CodeForge
            </h1>

            <p className="text-xs text-zinc-400">
              Online Development Environment
            </p>
          </div>

        </div>


        <div className="flex flex-wrap items-center gap-2">

          {/* Snippet title */}

          <input
            type="text"
            value={snippetTitle}
            onChange={(event) => setSnippetTitle(event.target.value)}
            maxLength={120}
            placeholder="Snippet title"
            className="w-36 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-indigo-500"
          />


          {/* Save button */}

          <button
            onClick={handleSaveSnippet}
            disabled={saving || loadingSnippet}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >

            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}

            {saving ? "Saving..." : "Save"}

          </button>


          {/* Copy link button */}

          {snippetSlug && (
            <button
              onClick={handleCopyLink}
              className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm transition hover:bg-zinc-700"
            >
              {copied ? (
                <Check size={16} className="text-emerald-400" />
              ) : (
                <Copy size={16} />
              )}

              {copied ? "Copied" : "Copy Link"}

            </button>
          )}


          {/* Language selector */}

          <div className="relative flex items-center">

            <select
              value={language}
              onChange={(event) =>
                changeLanguage(event.target.value as Language)
              }
              className="appearance-none rounded-lg border border-zinc-700 bg-zinc-800 py-2 pl-3 pr-9 text-sm text-white outline-none hover:border-zinc-500 focus:border-indigo-500"
            >
              <option value="python">Python 3.14</option>
              <option value="cpp">C++</option>
              <option value="java">Java 21</option>
              <option value="html">HTML / CSS / JS</option>
            </select>

            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-3 text-zinc-400"
            />

          </div>


          {/* Run button */}

          <button
            onClick={runCode}
            disabled={running || loadingSnippet}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >

            {running ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Play size={16} fill="currentColor" />
            )}

            {running ? "Running..." : "Run"}

          </button>

        </div>

      </header>


      {/* SNIPPET STATUS MESSAGES */}

      {(saveMessage || snippetError || loadingSnippet) && (

        <div className="shrink-0 border-b border-zinc-800 bg-zinc-900 px-5 py-2 text-sm">

          {loadingSnippet && (
            <div className="flex items-center gap-2 text-indigo-300">
              <Loader2 size={15} className="animate-spin" />
              Loading saved snippet...
            </div>
          )}

          {saveMessage && (
            <p className="text-emerald-400">
              {saveMessage}
            </p>
          )}

          {snippetError && (
            <p className="text-red-400">
              {snippetError}
            </p>
          )}

          {shareUrl && (
            <p className="mt-1 break-all text-xs text-zinc-400">
              Share URL: {shareUrl}
            </p>
          )}

        </div>

      )}


      {/* WORKSPACE */}

      <main className="flex min-h-0 flex-1 flex-col">

        {/* FILE EXPLORER / TABS */}

        <FileTabs
          files={files}
          activeFile={activeFile}
          onSelect={setActiveFile}
          onAddFile={addFile}
        />


        {/* EDITOR AND OUTPUT */}

        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">

          {/* CODE EDITOR */}

          <section className="flex min-h-0 min-w-0 flex-1 flex-col border-r border-zinc-800">

            <div className="flex h-9 shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4">

              <span className="text-xs text-zinc-400">
                {currentFile?.name ?? "No file selected"}
              </span>

              <span className="text-xs text-zinc-500">
                {language.toUpperCase()}
              </span>

            </div>

            <div className="min-h-0 flex-1">

              {currentFile ? (
                <CodeEditor
                  filename={currentFile.name}
                  value={currentFile.content}
                  onChange={updateFileContent}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-zinc-500">
                  Select a file to start coding.
                </div>
              )}

            </div>

          </section>


          {/* OUTPUT PANEL */}

          <section className="flex h-[42%] min-h-0 shrink-0 flex-col border-t border-zinc-800 lg:h-auto lg:w-[42%] lg:border-l-0 lg:border-t-0">

            <OutputPane
              stdin={stdin}
              onStdinChange={setStdin}
              output={output}
              error={error}
              preview={preview}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              executionTime={executionTime}
              status={status}
            />

          </section>

        </div>

      </main>


      {/* STATUS BAR */}

      <footer className="flex h-7 shrink-0 items-center justify-between border-t border-zinc-800 bg-indigo-950 px-4 text-xs text-indigo-100">

        <div className="flex items-center gap-2">
          <Terminal size={13} />
          CodeForge IDE
        </div>

        <div className="flex items-center gap-4">
          <span>{files.length} file(s)</span>
          <span>{language.toUpperCase()}</span>
          <span>UTF-8</span>
        </div>

      </footer>

    </div>

  );
}

export default App;
