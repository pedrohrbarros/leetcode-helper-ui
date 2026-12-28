"use client";

import styles from "./error.module.css";

export default function ErrorPage() {
  return (
    <main className={styles.page}>
      <h1>This page couldn&apos;t be loaded</h1>
      <p>The backend or LeetCode may be unavailable. Wait a moment, then try again.</p>
      <button onClick={() => window.location.reload()}>Try again</button>
    </main>
  );
}
