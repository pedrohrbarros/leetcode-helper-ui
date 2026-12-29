"use client";

import dynamic from "next/dynamic";
import type { Language } from "@/api";
import type { SaveStatus as Status } from "@/code-saver";
import { CodeRunner } from "./code-runner";
import styles from "./code-window.module.css";
import { SaveStatus } from "./save-status";

// The editor is large and only works in the browser, so it loads when the first window opens.
const CodeEditor = dynamic(() => import("./code-editor"), {
  ssr: false,
  loading: () => <p className={styles.loading}>Loading the editor…</p>,
});

type CodeWindowProps = {
  languages: Language[];
  languages_with_code: Language[];
  language: Language;
  onLanguageChange: (language: Language) => void;
  code: string;
  onCodeChange: (code: string) => void;
  save_status?: Status; // Missing until the code changes
  onSaveRetry: () => void;
};

export function CodeWindow({
  languages,
  languages_with_code,
  language,
  onLanguageChange,
  code,
  onCodeChange,
  save_status,
  onSaveRetry,
}: CodeWindowProps) {
  function handleLanguageChange(slug: string) {
    onLanguageChange(languages.find((language) => language.slug === slug) ?? language);
  }

  // Without this, a part marked "Continue" could open an empty editor with no explanation.
  const has_code_elsewhere = !code.trim() && languages_with_code.length > 0;

  return (
    <div className={styles.window}>
      <div className={styles.toolbar}>
        <select
          aria-label="Language"
          value={language.slug}
          onChange={(event) => handleLanguageChange(event.target.value)}
        >
          {languages.map(({ name, slug }) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </select>
        {has_code_elsewhere && (
          <p className={styles.hint}>
            You have code for this part in {languages_with_code.map(({ name }) => name).join(", ")}.
          </p>
        )}
        {save_status && <SaveStatus status={save_status} onRetry={onSaveRetry} />}
      </div>
      <CodeEditor key={language.slug} language={language} code={code} onCodeChange={onCodeChange} />
      <CodeRunner key={`${language.slug}-runner`} language={language} code={code} />
    </div>
  );
}
