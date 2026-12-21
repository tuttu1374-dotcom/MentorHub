"use client";

import { useRef, useState } from "react";
import Editor from "@monaco-editor/react";

type Language = "javascript" | "python";

interface PyodideRuntime {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (options: {
    batched: (text: string) => void;
  }) => void;
  setStderr: (options: {
    batched: (text: string) => void;
  }) => void;
}

declare global {
  interface Window {
    loadPyodide?: (options: {
      indexURL: string;
    }) => Promise<PyodideRuntime>;
  }
}

const PYODIDE_URL =
  "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";

const samples: Record<Language, string> = {
  javascript: `// Welcome to MentorHub

function greet(name) {
  return "Hello, " + name;
}

console.log(greet("MentorHub"));`,

  python: `# Welcome to MentorHub

def greet(name):
    return "Hello, " + name

print(greet("MentorHub"))`,
};

export default function CodeEditorPage() {
  const [language, setLanguage] = useState<Language>("javascript");
  const [code, setCode] = useState(samples.javascript);
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);

  const pyodideRef = useRef<PyodideRuntime | null>(null);
  const scriptPromise = useRef<Promise<void> | null>(null);

  const loadPython = async () => {
    
    if (!window.loadPyodide) {
      if (!scriptPromise.current) {
        scriptPromise.current = new Promise<void>(
          (resolve, reject) => {
            const script = document.createElement("script");

            script.src = PYODIDE_URL + "pyodide.js";
            script.async = true;

            script.onload = () => resolve();
            script.onerror = () => {
              scriptPromise.current = null;
              reject(
                new Error(
                  "Python engine load nahi hua. Internet connection check karein."
                )
              );
            };

            document.head.appendChild(script);
          }
        );
      }

      await scriptPromise.current;
    }

    if (!pyodideRef.current) {
      if (!window.loadPyodide) {
        throw new Error("Python engine initialize nahi hua.");
      }

      pyodideRef.current = await window.loadPyodide({
        indexURL: PYODIDE_URL,
      });
    }

    return pyodideRef.current;
  };

  const runCode = async () => {
    setRunning(true);
    setOutput("Running code...");

    try {
      if (language === "javascript") {
        const logs: string[] = [];

        const safeConsole = {
          log: (...args: unknown[]) =>
            logs.push(args.map(String).join(" ")),
          error: (...args: unknown[]) =>
            logs.push("Error: " + args.map(String).join(" ")),
          warn: (...args: unknown[]) =>
            logs.push("Warning: " + args.map(String).join(" ")),
        };

        const execute = new Function(
          "console",
          `"use strict";\n${code}`
        );

        execute(safeConsole);

        setOutput(
          logs.join("\n") || "Code executed successfully. No output."
        );
      } else {
        const pyodide = await loadPython();
        const pythonLogs: string[] = [];

        pyodide.setStdout({
          batched: (text: string) => pythonLogs.push(text),
        });

        pyodide.setStderr({
          batched: (text: string) => pythonLogs.push(text),
        });

        await pyodide.runPythonAsync(code);

        setOutput(
          pythonLogs.join("\n") ||
            "Python code executed successfully. No output."
        );
      }
    } catch (error) {
      setOutput(
        error instanceof Error
          ? error.message
          : "Code execution failed."
      );
    } finally {
      setRunning(false);
    }
  };

  const changeLanguage = (nextLanguage: Language) => {
    setLanguage(nextLanguage);
    setCode(samples[nextLanguage]);
    setOutput("");
  };

  const clearCode = () => {
    setCode("");
    setOutput("");
  };

  const downloadCode = () => {
    const extension =
      language === "javascript" ? "js" : "py";

    const blob = new Blob([code], {
      type: "text/plain",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `mentorhub-code.${extension}`;
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-purple-800 p-5 text-white">
          <div>
            <h1 className="text-2xl font-bold">
              MentorHub Code Editor
            </h1>
            <p className="mt-1 text-sm text-purple-200">
              Practice, write and execute your code
            </p>
          </div>

          <span className="rounded-lg bg-purple-600 px-4 py-2 text-sm">
            Personal Code Editor
          </span>
        </header>

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">

          <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-800 p-4">
            <div>
              <h2 className="font-semibold text-white">
                Code Workspace
              </h2>
              <p className="text-xs text-gray-300">
                {language === "javascript"
                  ? "script.js"
                  : "main.py"}
              </p>
            </div>

            <select
              value={language}
              onChange={(e) =>
                changeLanguage(e.target.value as Language)
              }
              className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-gray-900"
            >
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2 border-b bg-gray-100 p-3">
            <button
              onClick={runCode}
              disabled={running}
              className="rounded-lg bg-green-600 px-5 py-2 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              {running ? "Running..." : "▶ Run Code"}
            </button>

            <button
              onClick={() => {
                setCode(samples[language]);
                setOutput("");
              }}
              className="rounded-lg bg-purple-100 px-4 py-2 text-sm font-semibold text-purple-800 hover:bg-purple-200"
            >
              Sample Code
            </button>

            <button
              onClick={clearCode}
              className="rounded-lg bg-red-100 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-200"
            >
              Clear
            </button>

            <button
              onClick={downloadCode}
              className="rounded-lg bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-200"
            >
              Download
            </button>
          </div>

          <div className="h-[500px]">
            <Editor
              height="100%"
              language={language}
              theme="vs-dark"
              value={code}
              onChange={(value) => setCode(value ?? "")}
              options={{
                fontSize: 15,
                minimap: { enabled: false },
                automaticLayout: true,
                scrollBeyondLastLine: false,
                wordWrap: "on",
                tabSize: 4,
                lineNumbers: "on",
                autoClosingBrackets: "always",
                formatOnPaste: true,
                padding: { top: 16 },
              }}
            />
          </div>

          <div className="bg-gray-900 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-white">
                Output
              </h3>

              <button
                onClick={() => setOutput("")}
                className="text-sm text-gray-300 hover:text-white"
              >
                Clear Output
              </button>
            </div>

            <pre className="min-h-24 whitespace-pre-wrap break-words rounded-lg bg-black p-4 font-mono text-sm text-green-400">
              {output || "Your program output will appear here..."}
            </pre>
          </div>
        </section>

        <p className="mt-4 text-center text-sm text-gray-500">
          MentorHub | Personal Coding Workspace
        </p>

      </div>
    </main>
  );
}