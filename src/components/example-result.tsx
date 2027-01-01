import type { Signature } from "@/api";
import type { ExampleResult as Result } from "@/code-runner";
import { compareAnswers, type Verdict } from "@/compare-answers";
import type { Example } from "@/examples";
import styles from "./example-result.module.css";

const verdict_texts: Record<Verdict | "error", string> = {
  passed: "Passed",
  reordered: "Same values in another order. Check if the question accepts any order.",
  different: "Different from the expected answer",
  unknown: "The expected answer couldn't be read from the question",
  error: "Error",
};

type ExampleResultProps = {
  number: number;
  example: Example;
  result: Result;
  lines: string[]; // What the code printed
  signature: Signature;
};

export function ExampleResult({ number, example, result, lines, signature }: ExampleResultProps) {
  const verdict =
    result.answer === null ? "error" : compareAnswers(result.answer, example.expected, signature);

  return (
    <section className={styles.example} data-verdict={verdict}>
      <h3>
        Example {number} <span className={styles.verdict}>{verdict_texts[verdict]}</span>
      </h3>
      <dl>
        <dt>Input</dt>
        <dd>{describeInput(example.input, signature)}</dd>
        {result.answer !== null && (
          <>
            <dt>Your answer</dt>
            <dd>{result.answer}</dd>
          </>
        )}
        {example.expected !== null && (
          <>
            <dt>Expected</dt>
            <dd>{example.expected}</dd>
          </>
        )}
        {lines.length > 0 && (
          <>
            <dt>Printed</dt>
            <dd>{lines.join("\n")}</dd>
          </>
        )}
      </dl>
      {result.error !== null && <pre className={styles.error}>{result.error}</pre>}
    </section>
  );
}

function describeInput(input: string, signature: Signature) {
  if (signature.kind === "class") return input;
  return input
    .split("\n")
    .map((value, index) => `${signature.params[index].name} = ${value}`)
    .join("\n");
}
