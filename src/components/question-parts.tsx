"use client";

import { useState } from "react";
import type { Language, PartCode } from "@/api";
import { runnable_languages } from "@/code-runner";
import type { QuestionPart as Part } from "@/question-parts";
import { QuestionPart } from "./question-part";
import styles from "./question-parts.module.css";

type QuestionPartsProps = {
  session_id: string;
  parts: Part[];
  languages: Language[];
  codes: PartCode[];
};

export function QuestionParts({ session_id, parts, languages, codes }: QuestionPartsProps) {
  // Every code window uses the same language, starting with the one used last.
  const [language, setLanguage] = useState(
    () =>
      languages.find(({ slug }) => slug === codes[0]?.language) ??
      languages.find(({ slug }) => runnable_languages.includes(slug)) ??
      languages[0],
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
            session_id={session_id}
            part_index={index}
            part={part}
            saved_codes={codes.filter(({ part_index }) => part_index === index)}
            languages={languages}
            language={language}
            onLanguageChange={setLanguage}
          />
        ),
      )}
    </div>
  );
}
