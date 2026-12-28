import Link from "next/link";
import { Suspense } from "react";
import { getWhiteboardSessions } from "@/api";
import { SignIn } from "@/components/sign-in";
import { Workspace } from "@/components/workspace";
import styles from "./page.module.css";

export default function HomePage() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const sessions = await getWhiteboardSessions();
  if (!sessions) return <SignIn />;

  return (
    <Workspace sessions={sessions}>
      <div className={styles.message}>
        {sessions.length > 0 ? (
          <p>Your sessions are in the sidebar.</p>
        ) : (
          <>
            <h1>Start your first session</h1>
            <p>Each session is about one LeetCode question.</p>
            <Link className="button" href="/sessions/new">
              New session
            </Link>
          </>
        )}
      </div>
    </Workspace>
  );
}
