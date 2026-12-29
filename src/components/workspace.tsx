"use client";

import Link from "next/link";
import { type ReactNode, useLayoutEffect, useState } from "react";
import type { WhiteboardSession } from "@/api";
import { DeleteSession } from "./delete-session";
import { GitHubLink } from "./github-link";
import { Logo } from "./logo";
import { ResizeHandle } from "./resize-handle";
import { SessionDate } from "./session-date";
import { SignOut } from "./sign-out";
import styles from "./workspace.module.css";

type WorkspaceProps = {
  sessions: WhiteboardSession[];
  current_id?: string;
  children: ReactNode;
};

export function Workspace({ sessions, current_id, children }: WorkspaceProps) {
  // An open question gets the space of the sidebar.
  const opens_with_sidebar = !current_id;
  const [is_sidebar_open, setIsSidebarOpen] = useState(opens_with_sidebar);

  // Next.js keeps the pages the user leaves, so this makes them start over when they come back.
  useLayoutEffect(() => () => setIsSidebarOpen(opens_with_sidebar), [opens_with_sidebar]);

  return (
    <div className={styles.workspace}>
      <header className={styles.header}>
        <button
          className={styles.toggle}
          aria-label={is_sidebar_open ? "Hide sidebar" : "Show sidebar"}
          title={is_sidebar_open ? "Hide sidebar" : "Show sidebar"}
          aria-expanded={is_sidebar_open}
          onClick={() => setIsSidebarOpen(!is_sidebar_open)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2.5" />
            <path d="M9 4v16" />
          </svg>
        </button>
        <Link className={styles.name} href="/">
          <Logo className={styles.logo} />
          LeetCode Helper
        </Link>
        <GitHubLink className={styles.github} />
      </header>
      <div className={styles.columns}>
        <aside className={styles.sidebar} hidden={!is_sidebar_open}>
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
                        onClick={() => session.id === current_id && setIsSidebarOpen(false)}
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
        {is_sidebar_open && <ResizeHandle name="--sidebar-width" label="Resize the sidebar" />}
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
