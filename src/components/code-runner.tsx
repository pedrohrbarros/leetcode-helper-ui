"use client";

import { useEffect, useRef, useState } from "react";
import type { Language } from "@/api";
import { runCode, runnable_languages, type RunResult } from "@/code-runner";
import styles from "./code-runner.module.css";

type CodeRunnerProps = {
  language: Language;
  code: string;
};

export function CodeRunner({ language, code }: CodeRunnerProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "running">("idle");
  const [lines, setLines] = useState<string[]>([]);
  const [result, setResult] = useState<RunResult | null>(null);
  const controller_ref = useRef<AbortController>(null);

  useEffect(() => () => controller_ref.current?.abort(), []);

  if (!runnable_languages.includes(language.slug)) {
    return <p className={styles.runner}>Only JavaScript and Python3 can be run for now.</p>;
  }

  async function handleRun() {
    const controller = new AbortController();
    controller_ref.current = controller;
    setStatus("loading");
    setLines([]);
    setResult(null);

    const new_result = await runCode(language.slug, code, {
      signal: controller.signal,
      onStart: () => setStatus("running"),
      onOutput: (text) => setLines((current) => [...current, text]),
    });
    setResult(new_result);
    setStatus("idle");
  }

  const is_silent = result && lines.length === 0 && result.value === null && result.error === null;
  const print_example = language.slug === "python3" ? "print(...)" : "console.log(...)";

  return (
    <div className={styles.runner}>
      {status === "idle" ? (
        <button onClick={handleRun} disabled={!code.trim()}>
          Run
        </button>
      ) : (
        <button onClick={() => controller_ref.current?.abort()}>Stop</button>
      )}
      <div className={styles.output} role="status" aria-label="Output">
        {status === "loading" && <p>Loading {language.name}…</p>}
        {status === "running" && <p>Running…</p>}
        {lines.length > 0 && <pre>{lines.join("\n")}</pre>}
        {result?.value != null && <pre className={styles.value}>{result.value}</pre>}
        {result?.error != null && <pre className={styles.error}>{result.error}</pre>}
        {is_silent && <p>The code ran without printing anything. Use {print_example} to see a value.</p>}
      </div>
    </div>
  );
}
