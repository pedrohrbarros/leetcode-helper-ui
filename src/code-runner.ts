import type { Signature } from "./api";

export const runnable_languages = ["javascript", "python3"];

const time_limit_ms = 10_000;
const failure_message = "The code couldn't be run. Reload the page and try again.";

type WorkerMessage =
  | { type: "started" }
  | { type: "output"; text: string }
  | { type: "example"; answer: string | null; error: string | null }
  | { type: "failed" }
  | { type: "finished"; value: string | null; error: string | null };

export type RunResult = Omit<Extract<WorkerMessage, { type: "finished" }>, "type">;

export type ExampleResult = Omit<Extract<WorkerMessage, { type: "example" }>, "type">;

// With a test, the code is called once for each input.
type Test = { signature: Signature; inputs: string[] };

type RunOptions = {
  signal: AbortSignal; // stops the code
  onStart: () => void;
  onOutput: (text: string) => void;
  test?: Test;
  onExampleEnd?: (result: ExampleResult) => void;
};

// Only one piece of code runs at a time.
let stopCurrentRun = () => {};
// Python takes a few seconds to load, so its sandbox is kept for the next run.
let python_sandbox: HTMLIFrameElement | null = null;

export async function runCode(
  language_slug: string,
  code: string,
  { signal, onStart, onOutput, test, onExampleEnd }: RunOptions,
): Promise<RunResult> {
  stopCurrentRun();

  const is_python = language_slug === "python3";
  const sandbox = (is_python && python_sandbox) || createSandbox();
  python_sandbox = null;

  const listeners = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const result = await new Promise<RunResult>((resolve, reject) => {
      const stop = () => reject(new Error("Stopped."));
      stopCurrentRun = stop;
      signal.addEventListener("abort", stop, { signal: listeners.signal });

      window.addEventListener(
        "message",
        ({ source, data }: MessageEvent<WorkerMessage>) => {
          if (source !== sandbox.contentWindow) return;
          if (data.type === "output") onOutput(data.text);
          if (data.type === "example") onExampleEnd?.({ answer: data.answer, error: data.error });
          if (data.type === "failed") reject(new Error(failure_message));
          if (data.type === "finished") resolve({ value: data.value, error: data.error });
          if (data.type === "started") {
            onStart();
            timer = setTimeout(
              () => reject(new Error(`Stopped after ${time_limit_ms / 1000} seconds.`)),
              time_limit_ms,
            );
          }
        },
        { signal: listeners.signal },
      );

      sendCode(sandbox, { language: language_slug, code, test }).catch(reject);
    });

    if (is_python) python_sandbox = sandbox;
    else sandbox.remove();
    return result;
  } catch (error) {
    // Removing the frame also ends its worker, even in the middle of an endless loop.
    sandbox.remove();
    return { value: null, error: (error as Error).message };
  } finally {
    clearTimeout(timer);
    listeners.abort();
  }
}

// Without "allow-same-origin", the code can't reach this page, its cookies or the backend session.
// Python needs a module worker, which such a frame can only start from a data: address.
function createSandbox() {
  const sandbox = document.createElement("iframe");
  sandbox.setAttribute("sandbox", "allow-scripts");
  sandbox.hidden = true;
  sandbox.srcdoc = `<script>
    let worker;
    addEventListener("message", ({ data }) => {
      if (!worker) {
        const address = "data:text/javascript," + encodeURIComponent(data.worker_code);
        worker = new Worker(address, { type: "module" });
        worker.onmessage = (event) => parent.postMessage(event.data, "*");
        worker.onerror = () => parent.postMessage({ type: "failed" }, "*");
      }
      worker.postMessage(data.input);
    });
  </script>`;
  return sandbox;
}

async function sendCode(
  sandbox: HTMLIFrameElement,
  input: { language: string; code: string; test?: Test },
) {
  let worker_code = "";
  if (!sandbox.isConnected) {
    const response = await fetch("/code-worker.js");
    if (!response.ok) throw new Error(failure_message);
    worker_code = await response.text();

    await new Promise((resolve) => {
      sandbox.addEventListener("load", resolve, { once: true });
      document.body.append(sandbox);
    });
  }
  sandbox.contentWindow?.postMessage({ worker_code, input }, "*");
}
