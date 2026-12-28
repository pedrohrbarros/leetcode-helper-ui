"use client";

import styles from "./error.module.css";

export default function ErrorPage() {
  return (
    <main className={styles.page}>
      <h1>Your sessions couldn&apos;t be loaded</h1>
      <p>Check that the backend is running, then try again.</p>
      <button onClick={() => window.location.reload()}>Try again</button>
    </main>
  );
}
