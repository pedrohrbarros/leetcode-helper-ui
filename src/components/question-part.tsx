"use client";

import { type MouseEvent, useEffect, useId, useState, useSyncExternalStore } from "react";
import type { Language, PartCode } from "@/api";
import { getCodeSaver } from "@/code-saver";
import type { QuestionPart as Part } from "@/question-parts";
import { CodeWindow } from "./code-window";
import styles from "./question-part.module.css";

type QuestionPartProps = {
  session_id: string;
  part_index: number;
  part: Part;
  saved_codes: PartCode[];
  languages: Language[];
  language: Language;
  onLanguageChange: (language: Language) => void;
};

export function QuestionPart({
  session_id,
  part_index,
  part,
  saved_codes,
  languages,
  language,
  onLanguageChange,
}: QuestionPartProps) {
  const [is_open, setIsOpen] = useState(false);
  const [code_saver] = useState(() => getCodeSaver(session_id, part_index, saved_codes));
  const { code_by_language, status_by_language } = useSyncExternalStore(
    code_saver.subscribe,
    code_saver.getState,
    code_saver.getState,
  );
  const languages_with_code = languages.filter(({ slug }) => code_by_language[slug]?.trim());
  const has_code = languages_with_code.length > 0;
  const text_id = useId();

  // Saves right away when the user leaves the page or switches tabs.
  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") code_saver.saveNow();
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      code_saver.saveNow();
    };
  }, [code_saver]);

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
          languages={languages}
          languages_with_code={languages_with_code}
          language={language}
          onLanguageChange={onLanguageChange}
          code={code_by_language[language.slug] ?? ""}
          onCodeChange={(code) => code_saver.saveLater(language.slug, code)}
          save_status={status_by_language[language.slug]}
          onSaveRetry={() => code_saver.saveNow()}
        />
      )}
    </section>
  );
}
