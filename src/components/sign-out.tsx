"use client";

import { useState } from "react";
import { discardCode, saveAllCode } from "@/code-saver";
import styles from "./sign-out.module.css";

export function SignOut() {
  const [status, setStatus] = useState<"idle" | "signing_out" | "failed">("idle");

  async function handleSignOut() {
    setStatus("signing_out");
    // Saving needs the login, so it must finish first.
    const is_saved = await saveAllCode();
    if (!is_saved && !window.confirm("Some of your code couldn't be saved. Sign out and lose it?")) {
      setStatus("idle");
      return;
    }

    const response = await fetch("/auth/logout", { method: "POST" }).catch(() => null);
    if (!response?.ok) {
      setStatus("failed");
      return;
    }
    discardCode();
    // Loading the page again also clears the sessions that this tab keeps in memory.
    window.location.replace("/");
  }

  return (
    <div className={styles.sign_out}>
      {status === "failed" && <p role="alert">Couldn&apos;t sign out. Try again.</p>}
      <button onClick={handleSignOut} disabled={status === "signing_out"}>
        {status === "signing_out" ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}
