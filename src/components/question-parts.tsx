"use client";

import { useState } from "react";
import type { Language } from "@/api";
import { runnable_languages } from "@/code-runner";
import type { QuestionPart as Part } from "@/question-parts";
import { QuestionPart } from "./question-part";
import styles from "./question-parts.module.css";

type QuestionPartsProps = {
  parts: Part[];
  languages: Language[];
};

export function QuestionParts({ parts, languages }: QuestionPartsProps) {
  // Every code window uses the same language.
  const [language, setLanguage] = useState(
    () => languages.find(({ slug }) => runnable_languages.includes(slug)) ?? languages[0],
  );

  return (
    <div className={styles.parts}>
      {parts.map((part, index) =>
        part.is_heading ? (
          <div key={index} className={styles.heading}>
            {part.content}
          </div>
        ) : (
          <QuestionPart
            key={index}
            part={part}
            languages={languages}
            language={language}
            onLanguageChange={setLanguage}
          />
        ),
      )}
    </div>
  );
}
