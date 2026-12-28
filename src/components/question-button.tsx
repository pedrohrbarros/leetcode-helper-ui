"use client";

import { useFormStatus } from "react-dom";
import type { Question } from "@/api";
import styles from "./question-button.module.css";

type QuestionButtonProps = {
  question: Question;
};

export function QuestionButton({ question }: QuestionButtonProps) {
  const { pending } = useFormStatus();
  const detail = question.paid_only ? "LeetCode Premium" : question.difficulty;

  return (
    <button className={styles.question} disabled={pending || question.paid_only}>
      <span className={styles.number}>{question.id}</span>
      <span className={styles.title}>{question.title}</span>
      <span className={styles.detail}>{pending ? "Creating…" : detail}</span>
    </button>
  );
}
