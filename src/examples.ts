import { type ChildNode, isTag, isText } from "domhandler";
import { parseDocument } from "htmlparser2";
import type { Signature } from "./api";

export type Example = {
  input: string; // One JSON value per line
  expected: string | null; // JSON, or null when it couldn't be found in the question's text
};

// LeetCode gives the inputs separately, but the expected answers only appear in the question's text.
export function getExamples(html: string, inputs: string[], signature: Signature): Example[] {
  const text = parseDocument(html).childNodes.map(getText).join("");
  const [, ...sections] = text.split(/\bOutput\b(?::|\s*\n)/);
  const answers = sections.map((section) => readAnswer(section.trim(), signature));
  // With a different number of each, there's no way to know which answer belongs to which input.
  const is_matched = answers.length === inputs.length;
  return inputs.map((input, index) => ({ input, expected: is_matched ? answers[index] : null }));
}

function getText(node: ChildNode): string {
  if (isText(node)) return node.data;
  return isTag(node) ? node.childNodes.map(getText).join("") : "";
}

function readAnswer(text: string, signature: Signature) {
  // Such as "2, nums = [2,2,_,_]", where only the first 2 items matter.
  const sized_answer = text.match(/^(\d+),\s*\w+\s*=\s*\[(.*?)\]/);
  if (signature.kind === "function" && signature.returns_output_size) {
    if (!sized_answer) return null;
    const [, size, items] = sized_answer;
    return normalizeJSON(`[${items.split(",").slice(0, Number(size)).join(",")}]`);
  }

  const value = text.slice(0, findValueEnd(text));
  const json = normalizeJSON(value);
  const is_text = signature.kind === "function" && ["string", "character"].includes(signature.return_type);
  // Older questions write text without quotes.
  return is_text && !json?.startsWith('"') ? JSON.stringify(value) : json;
}

// The text continues after the answer, so this finds where its brackets or quotes close.
function findValueEnd(text: string) {
  if (!text.startsWith("[") && !text.startsWith('"')) return text.match(/^\S*/)![0].length;

  let depth = 0;
  let is_in_quotes = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (is_in_quotes && character === "\\") index += 1;
    else if (character === '"') is_in_quotes = !is_in_quotes;
    else if (!is_in_quotes && character === "[") depth += 1;
    else if (!is_in_quotes && character === "]") depth -= 1;
    if (depth === 0 && !is_in_quotes) return index + 1;
  }
  return text.length;
}

function normalizeJSON(text: string) {
  try {
    return JSON.stringify(JSON.parse(text));
  } catch {
    return null;
  }
}
