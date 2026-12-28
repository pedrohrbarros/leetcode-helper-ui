import Link from "next/link";
import type { ReactNode } from "react";
import type { WhiteboardSession } from "@/api";
import { Logo } from "./logo";
import styles from "./workspace.module.css";

type WorkspaceProps = {
  sessions: WhiteboardSession[];
  children: ReactNode;
};

export function Workspace({ sessions, children }: WorkspaceProps) {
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
            <nav aria-label="Sessions">
              <ul className={styles.sessions}>
                {sessions.map((session) => (
                  <li key={session.id}>{session.question_title}</li>
                ))}
              </ul>
            </nav>
          </>
        )}
      </aside>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
