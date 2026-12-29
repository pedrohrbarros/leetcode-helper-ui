"use client";

import { type MouseEvent, useId, useState } from "react";
import type { Language, PartCode } from "@/api";
import type { QuestionPart as Part } from "@/question-parts";
import { useCode } from "@/use-code";
import { CodeWindow } from "./code-window";
import styles from "./question-part.module.css";

type QuestionPartProps = {
  session_id: string;
  part_index: number;
  part: Part;
  codes: PartCode[];
  languages: Language[];
  language: Language;
  onLanguageChange: (language: Language) => void;
};

export function QuestionPart({ part, onLanguageChange, ...options }: QuestionPartProps) {
  const [is_open, setIsOpen] = useState(false);
  const code_props = useCode(options);
  const has_code = code_props.languages_with_code.length > 0;
  const text_id = useId();

  function handleClick(event: MouseEvent) {
    const is_link = (event.target as Element).closest("a");
    const is_selecting_text = window.getSelection()?.isCollapsed === false;
    if (!is_link && !is_selecting_text) setIsOpen(!is_open);
  }

  return (
    <section className={styles.part} data-open={is_open} data-has-code={has_code}>
      <div className={styles.row} onClick={handleClick}>
        {part.marker && <span className={styles.marker}>{part.marker}</span>}
        <div id={text_id} className={styles.text}>
          {part.content}
        </div>
        {/* A click here also reaches the row, which opens or closes the window. */}
        <button className={styles.toggle} aria-expanded={is_open} aria-describedby={text_id}>
          {is_open ? "Close" : has_code ? "Continue" : "Solve"}
        </button>
      </div>
      {is_open && (
        <CodeWindow
          {...code_props}
          languages={options.languages}
          language={options.language}
          onLanguageChange={onLanguageChange}
        />
      )}
    </section>
  );
}
