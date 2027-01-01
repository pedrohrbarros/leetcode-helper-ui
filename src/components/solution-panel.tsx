"use client";

import type { Language, PartCode } from "@/api";
import { useCode } from "@/use-code";
import type { Test } from "./code-runner";
import { CodeWindow } from "./code-window";
import styles from "./solution-panel.module.css";

// The full solution is saved like a part of the question, at a position no real part reaches. It's the
// highest one the backend accepts, and changing it would hide the solutions already saved.
const solution_index = 999;

type SolutionPanelProps = {
  session_id: string;
  codes: PartCode[];
  languages: Language[];
  language: Language;
  onLanguageChange: (language: Language) => void;
  test: Test | null;
};

export function SolutionPanel({ onLanguageChange, test, ...options }: SolutionPanelProps) {
  const code_props = useCode({
    ...options,
    part_index: solution_index,
    empty_code: options.language.starting_code,
  });

  return (
    <section className={styles.panel} aria-label="Full solution">
      <CodeWindow
        {...code_props}
        title="Full solution"
        languages={options.languages}
        language={options.language}
        onLanguageChange={onLanguageChange}
        test={test}
        is_full_height
      />
    </section>
  );
}
