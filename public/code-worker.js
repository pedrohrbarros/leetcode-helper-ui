// Runs the user's code. src/code-runner.ts starts this file as a worker inside an isolated frame.
// It receives { language, code } and answers with these messages:
//   { type: "started" }                 the language has loaded and the code is running
//   { type: "output", text }            something was printed
//   { type: "finished", value, error }  both are text or null

const pyodide_url = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
const max_output_lines = 1000;
const max_line_length = 10_000;

const runners = { javascript: runJavaScript, python3: runPython };
// Kept because the user's code could replace them.
const sendMessage = self.postMessage.bind(self);
const startTimer = self.setTimeout.bind(self);

let output_lines = 0;

self.onmessage = async ({ data }) => {
  output_lines = 0;
  const result = await runners[data.language](data.code);
  sendMessage({ type: "finished", value: null, error: null, ...result });
};

function print(text) {
  output_lines += 1;
  if (output_lines > max_output_lines) return;
  sendMessage({ type: "output", text: shorten(text) });
  if (output_lines === max_output_lines) {
    sendMessage({ type: "output", text: `Only the first ${max_output_lines} lines are shown.` });
  }
}

function shorten(text) {
  return text.length > max_line_length ? `${text.slice(0, max_line_length)}…` : text;
}

// JavaScript

const pending_timers = new Set();

async function runJavaScript(code) {
  for (const method of ["log", "info", "debug", "warn", "error"]) {
    console[method] = (...values) =>
      print(values.map((value) => (typeof value === "string" ? value : format(value))).join(" "));
  }
  // Counts the timers, so the run only finishes after the last one.
  self.setTimeout = (callback, delay, ...args) => {
    const timer = startTimer(() => {
      pending_timers.delete(timer);
      callback(...args);
    }, delay);
    pending_timers.add(timer);
    return timer;
  };
  const stopTimer = self.clearTimeout.bind(self);
  self.clearTimeout = (timer) => {
    pending_timers.delete(timer);
    stopTimer(timer);
  };

  const errors = [];
  self.onerror = (_message, _file, _line, _column, error) => {
    errors.push(error);
    return true;
  };
  self.onunhandledrejection = (event) => {
    errors.push(event.reason);
    event.preventDefault();
  };

  sendMessage({ type: "started" });
  try {
    // Calling eval indirectly runs the code outside this function.
    const value = await (0, eval)(`${code}\n//# sourceURL=code.js`);
    do {
      await new Promise((resolve) => startTimer(resolve, 10));
    } while (pending_timers.size > 0 && errors.length === 0);
    if (errors.length > 0) throw errors[0];
    return { value: value === undefined ? null : shorten(format(value)) };
  } catch (error) {
    return { error: describeError(error) };
  }
}

function describeError(error) {
  if (!(error instanceof Error)) return `Uncaught ${format(error)}`;
  const line = error.stack?.match(/code\.js:(\d+)/)?.[1];
  return `${error.name}: ${error.message}${line ? ` (line ${line})` : ""}`;
}

// Writes a value the way it looks in code. `parents` finds objects that contain themselves.
function format(value, parents = []) {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "function") return `[Function ${value.name || "anonymous"}]`;
  if (typeof value !== "object" || value === null) return Object.is(value, -0) ? "-0" : String(value);
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (value instanceof Date || value instanceof RegExp) return String(value);
  if (value instanceof Promise) return "Promise";
  if (parents.includes(value)) return "[Circular]";
  if (parents.length > 100) return "…";

  const formatInside = (item) => format(item, [...parents, value]);
  const wrap = (items, open, close) =>
    items.length > 0 ? `${open} ${items.join(", ")} ${close}` : `${open}${close}`;
  if (Array.isArray(value) || ArrayBuffer.isView(value)) {
    return `[${Array.from(value, formatInside).join(", ")}]`;
  }
  if (value instanceof Map) {
    const items = [...value].map(([key, item]) => `${formatInside(key)} => ${formatInside(item)}`);
    return wrap(items, `Map(${value.size}) {`, "}");
  }
  if (value instanceof Set) return wrap([...value].map(formatInside), `Set(${value.size}) {`, "}");

  const class_name = value.constructor?.name;
  const items = Object.entries(value).map(([key, item]) => `${key}: ${formatInside(item)}`);
  return wrap(items, class_name && class_name !== "Object" ? `${class_name} {` : "{", "}");
}

// Python

// Like on LeetCode, common modules are already imported.
const python_setup = `
import sys
from pyodide.code import eval_code_async

SETUP = """
import bisect, collections, functools, heapq, itertools, math, random, re, string
from bisect import *
from collections import *
from functools import *
from heapq import *
from itertools import *
from math import *
from typing import *
"""

async def run_code(code):
    variables = {"__name__": "__main__"}
    exec(SETUP, variables)
    try:
        value = await eval_code_async(code, variables, filename="code.py")
        return None if value is None else repr(value)
    finally:
        sys.stdout.flush()
        sys.stderr.flush()
`;

let python = null;

async function runPython(code) {
  try {
    python ??= await loadPython();
    await python.loadPackagesFromImports(code, { messageCallback() {}, errorCallback() {} });
  } catch {
    return { error: "Python couldn't be loaded. Check your connection and try again." };
  }

  sendMessage({ type: "started" });
  try {
    const value = await python.globals.get("run_code")(code);
    return { value: value === undefined ? null : shorten(value) };
  } catch (error) {
    // Skips the lines about Pyodide itself.
    const start = error.message.indexOf('  File "code.py"');
    return { error: shorten(error.message.slice(Math.max(start, 0)).trimEnd()) };
  } finally {
    printUnfinishedLine();
  }
}

// Python can print part of a line, so the text waits here until the line ends.
const decoder = new TextDecoder();
let unfinished_line = "";

function printPython(bytes) {
  const lines = (unfinished_line + decoder.decode(bytes, { stream: true })).split("\n");
  unfinished_line = lines.pop();
  lines.forEach(print);
  return bytes.length;
}

function printUnfinishedLine() {
  if (unfinished_line) print(unfinished_line);
  unfinished_line = "";
}

async function loadPython() {
  const { loadPyodide } = await import(`${pyodide_url}pyodide.mjs`);
  const pyodide = await loadPyodide({ indexURL: pyodide_url });
  pyodide.setStdout({ write: printPython });
  pyodide.setStderr({ write: printPython });
  await pyodide.runPythonAsync(python_setup);
  return pyodide;
}
