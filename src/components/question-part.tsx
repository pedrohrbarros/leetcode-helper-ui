"use client";

import { type MouseEvent, useId, useState } from "react";
import type { Language } from "@/api";
import type { QuestionPart as Part } from "@/question-parts";
import { CodeWindow } from "./code-window";
import styles from "./question-part.module.css";

type QuestionPartProps = {
  part: Part;
  languages: Language[];
  language: Language;
  onLanguageChange: (language: Language) => void;
};

export function QuestionPart({ part, languages, language, onLanguageChange }: QuestionPartProps) {
  const [is_open, setIsOpen] = useState(false);
  // Kept here, so closing the window or changing the language doesn't lose any code.
  const [code_by_language, setCodeByLanguage] = useState<Record<string, string>>({});
  const text_id = useId();

  function handleClick(event: MouseEvent) {
    const is_link = (event.target as Element).closest("a");
    const is_selecting_text = window.getSelection()?.isCollapsed === false;
    if (!is_link && !is_selecting_text) setIsOpen(!is_open);
  }

  return (
    <section className={styles.part} data-open={is_open}>
      <div className={styles.row} onClick={handleClick}>
        {part.marker && <span className={styles.marker}>{part.marker}</span>}
        <div id={text_id} className={styles.text}>
          {part.content}
        </div>
        {/* A click here also reaches the row, which opens or closes the window. */}
        <button className={styles.toggle} aria-expanded={is_open} aria-describedby={text_id}>
          {is_open ? "Close" : "Solve"}
        </button>
      </div>
      {is_open && (
        <CodeWindow
          languages={languages}
          language={language}
          onLanguageChange={onLanguageChange}
          code={code_by_language[language.slug] ?? ""}
          onCodeChange={(code) =>
            setCodeByLanguage((current) => ({ ...current, [language.slug]: code }))
          }
        />
      )}
    </section>
  );
}
