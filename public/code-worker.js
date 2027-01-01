// Runs the user's code. src/code-runner.ts starts this file as a worker inside an isolated frame.
// It receives { language, code, test } and answers with these messages:
//   { type: "started" }                 the language has loaded and the code is running
//   { type: "output", text }            something was printed
//   { type: "example", answer, error }  one of the test's inputs was run; the answer is JSON
//   { type: "finished", value, error }  both are text or null
// Without `test`, the value is the result of the last line. With it, the code is called once for each of
// `test.inputs`, as `test.signature` describes. The Signature type is in src/api.ts.

const pyodide_url = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
const max_output_lines = 1000;
const max_line_length = 10_000;
const max_nodes = 100_000; // In the linked lists and trees that the code returns

const runners = { javascript: runJavaScript, python3: runPython };
// Kept because the user's code could replace them.
const sendMessage = self.postMessage.bind(self);
const startTimer = self.setTimeout.bind(self);

let output_lines = 0;

self.onmessage = async ({ data }) => {
  output_lines = 0;
  const result = await runners[data.language](data.code, data.test);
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

function sendExample(answer, error) {
  sendMessage({ type: "example", answer, error });
}

function shorten(text) {
  return text.length > max_line_length ? `${text.slice(0, max_line_length)}…` : text;
}

// JavaScript

const pending_timers = new Set();

async function runJavaScript(code, test) {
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

  // LeetCode defines these classes for the code that uses them.
  if (test) Object.assign(self, { ListNode, TreeNode });
  // Ends with the function or class to test, because only the same piece of code can see it.
  const ending = test ? `;typeof ${test.signature.name} === "undefined" ? null : ${test.signature.name}` : "";

  sendMessage({ type: "started" });
  try {
    // Calling eval indirectly runs the code outside this function.
    const value = await (0, eval)(`${code}\n${ending}\n//# sourceURL=code.js`);
    if (test) {
      if (!value) return { error: `${test.signature.name} isn't defined. Keep the name from the starting code.` };
      for (const input of test.inputs) await runExample(value, test.signature, input);
      return {};
    }
    do {
      await new Promise((resolve) => startTimer(resolve, 10));
    } while (pending_timers.size > 0 && errors.length === 0);
    if (errors.length > 0) throw errors[0];
    return { value: value === undefined ? null : shorten(format(value)) };
  } catch (error) {
    return { error: describeError(error) };
  }
}

async function runExample(solution, signature, input) {
  try {
    const values = input.split("\n").map((line) => JSON.parse(line));
    const run = signature.kind === "class" ? callMethods : callFunction;
    const answer = await run(solution, signature, values);
    // JSON has no undefined, so a missing answer is shown as it is.
    sendExample(JSON.stringify(answer, replaceValue) ?? "undefined", null);
  } catch (error) {
    sendExample(null, describeError(error));
  }
}

async function callFunction(solution, signature, values) {
  const args = values.map((value, index) => readValue(value, signature.params[index].type));
  const result = await solution(...args);
  if (signature.output_param === null) return writeValue(result, signature.return_type);

  const { type } = signature.params[signature.output_param];
  const output = writeValue(args[signature.output_param], type);
  return signature.returns_output_size ? output.slice(0, result) : output;
}

async function callMethods(solution, signature, [names, values]) {
  const readValues = (params, index) => params.map(({ type }, i) => readValue(values[index][i], type));
  const object = new solution(...readValues(signature.constructor_params, 0));
  const results = [null];
  for (let index = 1; index < names.length; index += 1) {
    const method = signature.methods.find(({ name }) => name === names[index]);
    const result = await object[method.name](...readValues(method.params, index));
    results.push(method.return_type === "void" ? null : writeValue(result, method.return_type));
  }
  return results;
}

function ListNode(val, next) {
  this.val = val === undefined ? 0 : val;
  this.next = next === undefined ? null : next;
}

function TreeNode(val, left, right) {
  this.val = val === undefined ? 0 : val;
  this.left = left === undefined ? null : left;
  this.right = right === undefined ? null : right;
}

// Turns JSON into what the code receives. Lists and trees are written as arrays.
function readValue(value, type) {
  if (type.endsWith("[]")) return value.map((item) => readValue(item, type.slice(0, -2)));
  if (type === "ListNode") return value.reduceRight((next, item) => new ListNode(item, next), null);
  if (type !== "TreeNode") return value;
  if (value.length === 0) return null;

  const nodes = value.map((item) => (item === null ? null : new TreeNode(item)));
  let next_index = 1;
  for (const node of nodes) {
    if (!node) continue;
    node.left = nodes[next_index] ?? null;
    node.right = nodes[next_index + 1] ?? null;
    next_index += 2;
  }
  return nodes[0];
}

// The opposite of readValue.
function writeValue(value, type) {
  if (type.endsWith("[]")) {
    const can_be_read = Array.isArray(value) || ArrayBuffer.isView(value);
    return can_be_read ? Array.from(value, (item) => writeValue(item, type.slice(0, -2))) : value;
  }
  if (type === "ListNode") {
    const items = [];
    for (let node = value; node; node = node.next) {
      if (items.length === max_nodes) throw new Error("The linked list never ends.");
      items.push(node.val);
    }
    return items;
  }
  if (type !== "TreeNode") return value;

  const items = [];
  const nodes = [value];
  for (const node of nodes) {
    if (items.length > max_nodes) throw new Error("The tree never ends.");
    items.push(node ? node.val : null);
    if (node) nodes.push(node.left, node.right);
  }
  while (items.length > 0 && items.at(-1) === null) items.pop();
  return items;
}

function replaceValue(_key, value) {
  return typeof value === "bigint" ? Number(value) : value;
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
import inspect, json, sys, traceback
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
        flush()

def flush():
    sys.stdout.flush()
    sys.stderr.flush()

# LeetCode defines these classes for the code that uses them.
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

# Does the same as the JavaScript functions above. Returns an error, or None.
async def run_examples(code, test, send_example, max_nodes):
    test = json.loads(test)
    signature = test["signature"]
    variables = {"__name__": "__main__", "ListNode": ListNode, "TreeNode": TreeNode}
    exec(SETUP, variables)
    try:
        await eval_code_async(code, variables, filename="code.py")
    finally:
        flush()

    is_class = signature["kind"] == "class"
    class_name = signature["name"] if is_class else "Solution"
    solution = variables.get(class_name)
    if not inspect.isclass(solution):
        return f"{class_name} isn't defined. Keep the name from the starting code."

    for text in test["inputs"]:
        answer = error = None
        try:
            values = [json.loads(line) for line in text.split("\\n")]
            run = call_methods if is_class else call_function
            result = run(solution, signature, values, max_nodes)
            answer = json.dumps(result, ensure_ascii=False, separators=(",", ":"), default=reject_value)
        except Exception:
            error = traceback.format_exc()
        flush()
        send_example(answer, error)

def reject_value(value):
    raise TypeError(f"The answer contains a {type(value).__name__}, which can't be compared.")

def call_function(solution, signature, values, max_nodes):
    args = [read_value(value, param["type"]) for value, param in zip(values, signature["params"])]
    result = getattr(solution(), signature["name"])(*args)
    output_param = signature["output_param"]
    if output_param is None:
        return write_value(result, signature["return_type"], max_nodes)
    output = write_value(args[output_param], signature["params"][output_param]["type"], max_nodes)
    return output[:result] if signature["returns_output_size"] else output

def call_methods(solution, signature, values, max_nodes):
    def read_values(params, items):
        return [read_value(item, param["type"]) for item, param in zip(items, params)]

    names, args = values
    item = solution(*read_values(signature["constructor_params"], args[0]))
    methods = {method["name"]: method for method in signature["methods"]}
    results = [None]
    for name, items in zip(names[1:], args[1:]):
        method = methods[name]
        result = getattr(item, name)(*read_values(method["params"], items))
        is_void = method["return_type"] == "void"
        results.append(None if is_void else write_value(result, method["return_type"], max_nodes))
    return results

def read_value(value, type):
    if type.endswith("[]"):
        return [read_value(item, type[:-2]) for item in value]
    if type == "double":
        return float(value)
    if type == "ListNode":
        node = None
        for item in reversed(value):
            node = ListNode(item, node)
        return node
    if type != "TreeNode" or not value:
        return None if type == "TreeNode" else value

    nodes = [None if item is None else TreeNode(item) for item in value]
    children = iter(nodes[1:])
    for node in nodes:
        if node:
            node.left = next(children, None)
            node.right = next(children, None)
    return nodes[0]

def write_value(value, type, max_nodes):
    if type.endswith("[]"):
        is_list = isinstance(value, (list, tuple))
        return [write_value(item, type[:-2], max_nodes) for item in value] if is_list else value
    if type == "ListNode":
        items = []
        while value:
            if len(items) == max_nodes:
                raise ValueError("The linked list never ends.")
            items.append(value.val)
            value = value.next
        return items
    if type != "TreeNode":
        return value

    items = []
    nodes = [value]
    for node in nodes:
        if len(items) > max_nodes:
            raise ValueError("The tree never ends.")
        items.append(node.val if node else None)
        if node:
            nodes += [node.left, node.right]
    while items and items[-1] is None:
        items.pop()
    return items
`;

let python = null;

async function runPython(code, test) {
  try {
    python ??= await loadPython();
    await python.loadPackagesFromImports(code, { messageCallback() {}, errorCallback() {} });
  } catch {
    return { error: "Python couldn't be loaded. Check your connection and try again." };
  }

  sendMessage({ type: "started" });
  try {
    if (test) {
      const runExamples = python.globals.get("run_examples");
      const error = await runExamples(code, JSON.stringify(test), sendPythonExample, max_nodes);
      return { error: error ?? null };
    }
    const value = await python.globals.get("run_code")(code);
    return { value: value === undefined ? null : shorten(value) };
  } catch (error) {
    return { error: describePythonError(error.message) };
  } finally {
    printUnfinishedLine();
  }
}

function sendPythonExample(answer, error) {
  printUnfinishedLine();
  sendExample(answer ?? null, error ? describePythonError(error) : null);
}

// Skips the lines about Pyodide and this file.
function describePythonError(message) {
  const start = message.indexOf('  File "code.py"');
  const text = message.trimEnd();
  // An error found outside the user's code, such as in its answer, only needs the last line.
  return shorten(start === -1 ? text.slice(text.lastIndexOf("\n") + 1) : text.slice(start));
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
