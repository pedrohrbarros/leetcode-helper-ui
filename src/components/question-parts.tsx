import type { Language, PartCode } from "@/api";
import type { QuestionPart as Part } from "@/question-parts";
import { QuestionPart } from "./question-part";
import styles from "./question-parts.module.css";

type QuestionPartsProps = {
  session_id: string;
  parts: Part[];
  codes: PartCode[];
  languages: Language[];
  language: Language;
  onLanguageChange: (language: Language) => void;
};

export function QuestionParts({ parts, ...code_props }: QuestionPartsProps) {
  return (
    <div className={styles.parts}>
      {parts.map((part, index) =>
        part.is_heading ? (
          <div key={index} className={styles.heading}>
            {part.content}
          </div>
        ) : (
          <QuestionPart key={index} {...code_props} part_index={index} part={part} />
        ),
      )}
    </div>
  );
}
