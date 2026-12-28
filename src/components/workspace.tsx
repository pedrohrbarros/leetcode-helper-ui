import type { WhiteboardSession } from "@/api";
import { Logo } from "./logo";
import styles from "./workspace.module.css";

type WorkspaceProps = {
  sessions: WhiteboardSession[];
};

export function Workspace({ sessions }: WorkspaceProps) {
  const has_sessions = sessions.length > 0;
  // Enabled once the question search exists.
  const new_session_button = <button disabled>New session</button>;

  return (
    <div className={styles.workspace}>
      <aside className={styles.sidebar}>
        <p className={styles.name}>
          <Logo className={styles.logo} />
          LeetCode Helper
        </p>
        {has_sessions && (
          <>
            {new_session_button}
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
      <main className={styles.main}>
        {has_sessions ? (
          <p>Pick a session from the sidebar.</p>
        ) : (
          <>
            <h1>Start your first session</h1>
            <p>Each session is about one LeetCode question.</p>
            {new_session_button}
          </>
        )}
      </main>
    </div>
  );
}
