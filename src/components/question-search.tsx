"use client";

import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useRef, useState, useTransition } from "react";
import { startSession } from "@/actions";
import type { Question } from "@/api";
import styles from "./question-search.module.css";

// Waits for a pause in typing, so LeetCode doesn't get a request for every letter.
const search_delay_ms = 300;
const max_search_length = 200;

type SearchResult = {
  text: string;
  questions: Question[] | null; // null when the search failed
};

export function QuestionSearch() {
  const router = useRouter();
  const input_ref = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [active_index, setActiveIndex] = useState(-1);
  const [is_creating, startCreating] = useTransition();

  const search_text = text.trim();
  // Older results stay visible while a new search loads, but can't be picked.
  const is_current = result?.text === search_text;
  const questions = (search_text && result?.questions) || [];
  const active_question = questions[active_index];

  // autoFocus is ignored because this page arrives after the first render.
  useEffect(() => input_ref.current?.focus(), []);

  useEffect(() => {
    if (!search_text) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/questions?${new URLSearchParams({ text: search_text })}`, {
          signal: controller.signal,
        });
        if (response.status === 401) return router.push("/");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const found_questions: Question[] = await response.json();
        setResult({ text: search_text, questions: found_questions });
        setActiveIndex(found_questions.findIndex((question) => !question.paid_only));
      } catch {
        if (!controller.signal.aborted) setResult({ text: search_text, questions: null });
      }
    }, search_delay_ms);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search_text, router]);

  function pickQuestion(question: Question) {
    if (question.paid_only || !is_current || is_creating) return;
    startCreating(() => startSession(question.slug));
  }

  function moveActive(step: 1 | -1) {
    let index = active_index + step;
    while (questions[index]?.paid_only) index += step;
    if (questions[index]) setActiveIndex(index);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown") moveActive(1);
    else if (event.key === "ArrowUp") moveActive(-1);
    else if (event.key === "Enter" && active_question) pickQuestion(active_question);
    else if (event.key === "Escape") setText("");
    else return;
    event.preventDefault();
  }

  function getStatus() {
    if (is_creating) return "Creating your session…";
    if (!search_text) return "";
    if (!is_current) return "Searching…";
    if (!result.questions) return "The search failed. Change the text to try again.";
    if (questions.length === 0) return "No questions match. Check the title and try again.";
    return "";
  }

  return (
    <div>
      <label className={styles.label} htmlFor="question">
        Question title or number
      </label>
      <input
        ref={input_ref}
        id="question"
        className={styles.input}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={questions.length > 0}
        aria-controls="questions"
        aria-activedescendant={active_question && `question-${active_question.slug}`}
        placeholder="Two Sum"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={max_search_length}
        autoComplete="off"
        readOnly={is_creating}
      />
      <ul
        id="questions"
        className={styles.questions}
        role="listbox"
        aria-label="Questions"
        aria-busy={!is_current || is_creating}
        hidden={questions.length === 0}
      >
        {questions.map((question, index) => (
          <li
            key={question.slug}
            id={`question-${question.slug}`}
            className={styles.question}
            role="option"
            aria-selected={index === active_index}
            aria-disabled={question.paid_only}
            onMouseMove={() => !question.paid_only && setActiveIndex(index)}
            onClick={() => pickQuestion(question)}
          >
            <span className={styles.number}>{question.id}</span>
            <span className={styles.title}>{question.title}</span>
            <span className={styles.detail}>
              {question.paid_only ? "LeetCode Premium" : question.difficulty}
            </span>
          </li>
        ))}
      </ul>
      <p className={styles.status} role="status">
        {getStatus()}
      </p>
    </div>
  );
}
