"use client";

import { type ReactNode, useState } from "react";
import type { Language, PartCode } from "@/api";
import { runnable_languages } from "@/code-runner";
import type { QuestionPart } from "@/question-parts";
import type { Test } from "./code-runner";
import { QuestionParts } from "./question-parts";
import { ResizeHandle } from "./resize-handle";
import styles from "./session-view.module.css";
import { SolutionPanel } from "./solution-panel";

type SessionViewProps = {
  session_id: string;
  parts: QuestionPart[];
  languages: Language[];
  codes: PartCode[];
  test: Test | null;
  children: ReactNode; // The question's title
};

// The question on the left and the full solution on the right.
export function SessionView({
  session_id,
  parts,
  languages,
  codes,
  test,
  children,
}: SessionViewProps) {
  // Every code window uses the same language, starting with the one used last.
  const [language, setLanguage] = useState<Language | undefined>(
    () =>
      languages.find(({ slug }) => slug === codes[0]?.language) ??
      languages.find(({ slug }) => runnable_languages.includes(slug)) ??
      languages[0],
  );
  // LeetCode gives no languages for questions that can't be opened.
  const code_props = language && {
    session_id,
    codes,
    languages,
    language,
    onLanguageChange: setLanguage,
  };

  return (
    <div className={styles.view}>
      <article className={styles.question}>
        {children}
        {code_props && <QuestionParts {...code_props} parts={parts} />}
      </article>
      {code_props && (
        <>
          <ResizeHandle name="--question-width" label="Resize the question" />
          <SolutionPanel {...code_props} test={test} />
        </>
      )}
    </div>
  );
}
