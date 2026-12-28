import Form from "next/form";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { startSession } from "@/actions";
import { getWhiteboardSessions, searchQuestions } from "@/api";
import { QuestionButton } from "@/components/question-button";
import { Workspace } from "@/components/workspace";
import styles from "./page.module.css";

const max_search_length = 200;

export default function NewSessionPage({ searchParams }: PageProps<"/sessions/new">) {
  return (
    <Suspense>
      <NewSession search_params={searchParams} />
    </Suspense>
  );
}

type NewSessionProps = {
  search_params: PageProps<"/sessions/new">["searchParams"];
};

async function NewSession({ search_params }: NewSessionProps) {
  const sessions = await getWhiteboardSessions();
  if (!sessions) redirect("/");

  const { search } = await search_params;
  const text = typeof search === "string" ? search.trim().slice(0, max_search_length) : "";

  return (
    <Workspace sessions={sessions}>
      <div className={styles.content}>
        <h1>New session</h1>
        <Form className={styles.search} action="/sessions/new" role="search">
          <label htmlFor="search">Question title or number</label>
          <div className={styles.search_row}>
            <input
              key={text}
              id="search"
              name="search"
              type="search"
              placeholder="Two Sum"
              defaultValue={text}
              maxLength={max_search_length}
              autoComplete="off"
              autoFocus
              required
            />
            <button>Search</button>
          </div>
        </Form>
        {text && (
          <Suspense key={text} fallback={<p className={styles.message}>Searching…</p>}>
            <SearchResults text={text} />
          </Suspense>
        )}
      </div>
    </Workspace>
  );
}

async function SearchResults({ text }: { text: string }) {
  const questions = await searchQuestions(text);
  if (!questions) redirect("/");
  if (questions.length === 0) {
    return <p className={styles.message}>No questions match “{text}”. Check the title and try again.</p>;
  }

  return (
    <ul className={styles.results} aria-label="Questions">
      {questions.map((question) => (
        <li key={question.slug}>
          <form action={startSession.bind(null, question.slug)}>
            <QuestionButton question={question} />
          </form>
        </li>
      ))}
    </ul>
  );
}
