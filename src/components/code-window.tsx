"use client";

import dynamic from "next/dynamic";
import type { Language } from "@/api";
import type { SaveStatus as Status } from "@/code-saver";
import { CodeRunner, type Test } from "./code-runner";
import styles from "./code-window.module.css";
import { SaveStatus } from "./save-status";

// The editor is large and only works in the browser, so it loads when the first window opens.
const CodeEditor = dynamic(() => import("./code-editor"), {
  ssr: false,
  loading: () => <p className={styles.loading}>Loading the editor…</p>,
});

type CodeWindowProps = {
  title?: string;
  is_full_height?: boolean; // Fills the space around it instead of growing with the code
  languages: Language[];
  languages_with_code: Language[];
  language: Language;
  onLanguageChange: (language: Language) => void;
  code: string;
  onCodeChange: (code: string) => void;
  save_status?: Status; // Missing until the code changes
  onSaveRetry: () => void;
  test?: Test | null;
};

export function CodeWindow({
  title,
  is_full_height = false,
  languages,
  languages_with_code,
  language,
  onLanguageChange,
  code,
  onCodeChange,
  save_status,
  onSaveRetry,
  test,
}: CodeWindowProps) {
  function handleLanguageChange(slug: string) {
    onLanguageChange(languages.find((language) => language.slug === slug) ?? language);
  }

  // Without this, a part marked "Continue" could open an empty editor with no explanation.
  const has_code_elsewhere =
    languages_with_code.length > 0 && !languages_with_code.some(({ slug }) => slug === language.slug);

  return (
    <div className={styles.window} data-full-height={is_full_height}>
      <div className={styles.toolbar}>
        {title && <h2 className={styles.title}>{title}</h2>}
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
            You have code here in {languages_with_code.map(({ name }) => name).join(", ")}.
          </p>
        )}
        {save_status && <SaveStatus status={save_status} onRetry={onSaveRetry} />}
      </div>
      <div className={styles.editor}>
        <CodeEditor
          key={language.slug}
          language={language}
          code={code}
          onCodeChange={onCodeChange}
          is_full_height={is_full_height}
        />
      </div>
      <CodeRunner key={`${language.slug}-runner`} language={language} code={code} test={test} />
    </div>
  );
}
