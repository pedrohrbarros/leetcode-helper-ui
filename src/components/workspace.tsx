import Link from "next/link";
import type { ReactNode } from "react";
import type { WhiteboardSession } from "@/api";
import { DeleteSession } from "./delete-session";
import { Logo } from "./logo";
import { SessionDate } from "./session-date";
import { SignOut } from "./sign-out";
import styles from "./workspace.module.css";

type WorkspaceProps = {
  sessions: WhiteboardSession[];
  current_id?: string;
  children: ReactNode;
};

export function Workspace({ sessions, current_id, children }: WorkspaceProps) {
  return (
    <div className={styles.workspace}>
      <aside className={styles.sidebar}>
        <Link className={styles.name} href="/">
          <Logo className={styles.logo} />
          LeetCode Helper
        </Link>
        {sessions.length > 0 && (
          <>
            <Link className="button" href="/sessions/new">
              New session
            </Link>
            <nav className={styles.navigation} aria-label="Sessions">
              <ul className={styles.sessions}>
                {sessions.map((session) => (
                  <li key={session.id}>
                    <Link
                      href={`/sessions/${session.id}`}
                      aria-current={session.id === current_id ? "page" : undefined}
                    >
                      <span className={styles.title}>{session.question_title}</span>
                      <SessionDate className={styles.date} date={session.created_at} />
                    </Link>
                    <DeleteSession session={session} is_current={session.id === current_id} />
                  </li>
                ))}
              </ul>
            </nav>
          </>
        )}
        <SignOut />
      </aside>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
