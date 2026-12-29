"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { deleteSession } from "@/actions";
import type { WhiteboardSession } from "@/api";
import { discardCode } from "@/code-saver";
import { useLocalDate } from "@/use-local-date";
import styles from "./delete-session.module.css";

type DeleteSessionProps = {
  session: WhiteboardSession;
  is_current: boolean;
};

export function DeleteSession({ session, is_current }: DeleteSessionProps) {
  const [is_deleting, startDeleting] = useTransition();
  const [has_failed, setHasFailed] = useState(false);
  const dialog_ref = useRef<HTMLDialogElement>(null);
  const title_id = useId();
  const created_at = useLocalDate(session.created_at);
  const router = useRouter();

  function handleOpen() {
    setHasFailed(false);
    dialog_ref.current?.showModal();
  }

  function handleDelete() {
    setHasFailed(false);
    startDeleting(async () => {
      // The request itself fails when the user is offline.
      const is_deleted = await deleteSession(session.id).catch(() => false);
      if (!is_deleted) {
        setHasFailed(true);
        return;
      }
      discardCode(session.id);
      dialog_ref.current?.close();
      if (is_current) router.replace("/");
      router.refresh();
    });
  }

  return (
    <>
      <button
        className={styles.open}
        onClick={handleOpen}
        aria-label={`Delete ${session.question_title}, created ${created_at}`}
        title="Delete session"
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M2.5 4h11M6 4V2.5h4V4M4 4l.6 9.5h6.8L12 4M6.6 6.5v4.5M9.4 6.5v4.5" />
        </svg>
      </button>
      <dialog ref={dialog_ref} className={styles.dialog} aria-labelledby={title_id}>
        <h2 id={title_id}>Delete “{session.question_title}”?</h2>
        <p>
          This session was created on {created_at}. The code you wrote in it will be deleted too. This
          can&apos;t be undone.
        </p>
        {has_failed && (
          <p className={styles.error} role="alert">
            Couldn&apos;t delete the session. Try again.
          </p>
        )}
        <div className={styles.actions}>
          {/* First, so that it gets the focus when the dialog opens. */}
          <button className={styles.cancel} onClick={() => dialog_ref.current?.close()}>
            Cancel
          </button>
          <button className={styles.delete} onClick={handleDelete} disabled={is_deleting}>
            {is_deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </dialog>
    </>
  );
}
