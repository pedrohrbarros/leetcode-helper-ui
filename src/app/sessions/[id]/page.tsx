import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getWhiteboardSession, getWhiteboardSessions } from "@/api";
import { QuestionParts } from "@/components/question-parts";
import { Workspace } from "@/components/workspace";
import { splitQuestion } from "@/question-parts";
import styles from "./page.module.css";

type SessionPageProps = PageProps<"/sessions/[id]">;

export default function SessionPage({ params }: SessionPageProps) {
  return (
    <Suspense>
      <Session params={params} />
    </Suspense>
  );
}

async function Session({ params }: Pick<SessionPageProps, "params">) {
  const { id } = await params;
  const [sessions, session] = await Promise.all([getWhiteboardSessions(), getWhiteboardSession(id)]);
  if (!sessions || !session) redirect("/");

  const { question } = session;
  const parts = splitQuestion(question.description_html ?? "");

  return (
    <Workspace sessions={sessions} current_id={session.id}>
      <article className={styles.question}>
        <header className={styles.header}>
          <h1>
            {question.id}. {question.title}
          </h1>
          <p>
            {question.difficulty} ·{" "}
            <a href={question.link} target="_blank" rel="noreferrer">
              Open on LeetCode
            </a>
          </p>
          <p>
            {parts.length > 0
              ? "Click a part of the question to solve it in code."
              : "The text of this question isn't available."}
          </p>
        </header>
        <QuestionParts
          key={session.id}
          session_id={session.id}
          parts={parts}
          languages={question.languages}
          codes={session.codes}
        />
      </article>
    </Workspace>
  );
}
