import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getWhiteboardSessions } from "@/api";
import { QuestionSearch } from "@/components/question-search";
import { Workspace } from "@/components/workspace";
import styles from "./page.module.css";

export default function NewSessionPage() {
  return (
    <Suspense>
      <NewSession />
    </Suspense>
  );
}

async function NewSession() {
  const sessions = await getWhiteboardSessions();
  if (!sessions) redirect("/");

  return (
    <Workspace sessions={sessions}>
      <div className={styles.content}>
        <h1>New session</h1>
        <QuestionSearch />
      </div>
    </Workspace>
  );
}
