import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getWhiteboardSession, getWhiteboardSessions } from "@/api";
import { SessionView } from "@/components/session-view";
import { Workspace } from "@/components/workspace";
import { getExamples } from "@/examples";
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
  const html = question.description_html ?? "";
  const parts = splitQuestion(html);
  const { signature } = question;
  const test = signature && {
    signature,
    examples: getExamples(html, question.example_inputs, signature),
  };

  return (
    <Workspace sessions={sessions} current_id={session.id}>
      <SessionView
        key={session.id}
        session_id={session.id}
        parts={parts}
        languages={question.languages}
        codes={session.codes}
        test={test}
      >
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
          {parts.length === 0 && <p>The text of this question isn&apos;t available.</p>}
        </header>
      </SessionView>
    </Workspace>
  );
}
