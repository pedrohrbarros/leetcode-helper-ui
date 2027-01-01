"use client";

import { useEffect, useRef, useState } from "react";
import type { Language, Signature } from "@/api";
import { type ExampleResult as Result, runCode, runnable_languages, type RunResult } from "@/code-runner";
import { compareAnswers } from "@/compare-answers";
import type { Example } from "@/examples";
import styles from "./code-runner.module.css";
import { ExampleResult } from "./example-result";

export type Test = { signature: Signature; examples: Example[] };

type CodeRunnerProps = {
  language: Language;
  code: string;
  test?: Test | null; // null when the question's examples can't be run
};

type Output = {
  lines: string[];
  tested: { example: Example; result: Result; lines: string[] }[];
  result: RunResult | null;
};

const empty_output: Output = { lines: [], tested: [], result: null };

export function CodeRunner({ language, code, test }: CodeRunnerProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "running">("idle");
  const [is_testing, setIsTesting] = useState(false); // Whether the output is from a test
  const [{ lines, tested, result }, setOutput] = useState(empty_output);
  const controller_ref = useRef<AbortController>(null);

  useEffect(() => () => controller_ref.current?.abort(), []);

  if (!runnable_languages.includes(language.slug)) {
    return <p className={styles.runner}>Only JavaScript and Python3 can be run for now.</p>;
  }

  async function handleRun(current_test?: Test) {
    const controller = new AbortController();
    controller_ref.current = controller;
    setStatus("loading");
    setIsTesting(!!current_test);
    setOutput(empty_output);

    const new_result = await runCode(language.slug, code, {
      signal: controller.signal,
      onStart: () => setStatus("running"),
      onOutput: (text) => setOutput((output) => ({ ...output, lines: [...output.lines, text] })),
      test: current_test && {
        signature: current_test.signature,
        inputs: current_test.examples.map(({ input }) => input),
      },
      // What was printed since the last example belongs to this one.
      onExampleEnd: (example_result) =>
        setOutput((output) => {
          const example = current_test!.examples[output.tested.length];
          const new_tested = { example, result: example_result, lines: output.lines };
          return { ...output, lines: [], tested: [...output.tested, new_tested] };
        }),
    });
    setOutput((output) => ({ ...output, result: new_result }));
    setStatus("idle");
  }

  const is_silent =
    !is_testing && result && lines.length === 0 && result.value === null && result.error === null;
  const print_example = language.slug === "python3" ? "print(...)" : "console.log(...)";
  const verdicts = tested.map(
    ({ example, result: { answer } }) =>
      test && answer !== null && compareAnswers(answer, example.expected, test.signature),
  );
  const passed_count = verdicts.filter((verdict) => verdict === "passed").length;
  const reordered_count = verdicts.filter((verdict) => verdict === "reordered").length;

  return (
    <div className={styles.runner}>
      <div className={styles.buttons}>
        {status === "idle" ? (
          <>
            {test && (
              <button onClick={() => handleRun(test)} disabled={!code.trim()}>
                Test
              </button>
            )}
            <button
              className={test ? styles.secondary : undefined}
              onClick={() => handleRun()}
              disabled={!code.trim()}
            >
              Run
            </button>
          </>
        ) : (
          <button onClick={() => controller_ref.current?.abort()}>Stop</button>
        )}
        {test === null && <p>The examples of this question can&apos;t be tested here.</p>}
      </div>
      <div className={styles.output} role="status" aria-label="Output">
        {status === "loading" && <p>Loading {language.name}…</p>}
        {status === "running" && <p>Running…</p>}
        {is_testing && result && tested.length > 0 && (
          <p>
            Examples passed: {passed_count} of {test?.examples.length}.
            {reordered_count > 0 && ` Same values in another order: ${reordered_count}.`} LeetCode also
            uses hidden tests.
          </p>
        )}
        {test &&
          tested.map((item, index) => (
            <ExampleResult key={index} number={index + 1} signature={test.signature} {...item} />
          ))}
        {lines.length > 0 && <pre>{lines.join("\n")}</pre>}
        {result?.value != null && <pre className={styles.value}>{result.value}</pre>}
        {result?.error != null && <pre className={styles.error}>{result.error}</pre>}
        {is_silent && <p>The code ran without printing anything. Use {print_example} to see a value.</p>}
      </div>
    </div>
  );
}
