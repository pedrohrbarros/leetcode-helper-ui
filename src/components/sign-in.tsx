import { Logo } from "./logo";
import { config } from "@/config";
import styles from "./sign-in.module.css";

export function SignIn() {
  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <p className={styles.name}>
          <Logo className={styles.name_logo} />
          LeetCode Helper
        </p>
        <h1 className={styles.title}>Unravel the question, step by step.</h1>
        <p className={styles.description}>
          Pick a LeetCode question and work through it in your own session.
        </p>
        <a className={styles.sign_in} href={`${config.api_url}/auth/github`}>
          Sign in with GitHub
        </a>
      </div>
      <Logo className={styles.artwork} />
    </main>
  );
}
