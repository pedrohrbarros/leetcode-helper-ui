import type { SaveStatus as Status } from "@/code-saver";
import styles from "./save-status.module.css";

const messages: Record<Status, string> = {
  saving: "Saving…",
  saved: "Saved",
  failed: "Couldn't save.",
  signed_out: "Couldn't save: your login has expired. Sign in again in another tab.",
  too_long: "This code is too long to save. The limit is 50,000 characters.",
};

type SaveStatusProps = {
  status: Status;
  onRetry: () => void;
};

export function SaveStatus({ status, onRetry }: SaveStatusProps) {
  if (status === "saving" || status === "saved") {
    return <p className={styles.status}>{messages[status]}</p>;
  }
  return (
    <p className={`${styles.status} ${styles.problem}`} role="alert">
      {messages[status]}
      {status !== "too_long" && <button onClick={onRetry}>Try again</button>}
    </p>
  );
}
