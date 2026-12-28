import { type ChildNode, type Element, isTag, isText } from "domhandler";
import { parseDocument } from "htmlparser2";
import { createElement, Fragment, type ReactNode } from "react";

export type QuestionPart = {
  content: ReactNode;
  marker: string | null; // the bullet or number of a list item
  is_heading: boolean; // headings such as "Example 1:" have nothing to solve
};

const leetcode_url = "https://leetcode.com";

const allowed_tags = new Set(
  "p pre code strong b em i u sup sub ul ol li br img a table thead tbody tr th td h1 h2 h3 h4".split(" "),
);
const block_tags = new Set("p pre img table h1 h2 h3 h4".split(" "));
const container_tags = new Set(["div", "section"]);
// React doesn't accept the line breaks LeetCode writes between these elements.
const no_text_tags = new Set("ul ol table thead tbody tr".split(" "));

export function splitQuestion(html: string) {
  const parts: QuestionPart[] = [];
  // Like browsers, ignores the line break right after <pre>.
  const clean_html = html.replace(/(<pre[^>]*>)\r?\n/g, "$1");
  addParts(parseDocument(clean_html).childNodes, parts);
  return parts;
}

function addParts(nodes: ChildNode[], parts: QuestionPart[]) {
  let loose_nodes: ChildNode[] = []; // text that isn't inside a paragraph

  function addLooseNodes() {
    addPart(loose_nodes, parts);
    loose_nodes = [];
  }

  for (const node of nodes) {
    const tag = isTag(node) ? node.name : "";
    const is_list = tag === "ul" || tag === "ol";
    if (!is_list && !block_tags.has(tag) && !container_tags.has(tag)) {
      loose_nodes.push(node);
      continue;
    }

    addLooseNodes();
    if (is_list) addListItems(node as Element, parts);
    else if (container_tags.has(tag)) addParts((node as Element).childNodes, parts);
    else addPart([node], parts);
  }
  addLooseNodes();
}

function addListItems(list: Element, parts: QuestionPart[]) {
  const items = list.childNodes.filter((node) => isTag(node) && node.name === "li") as Element[];
  items.forEach((item, index) => {
    addPart(item.childNodes, parts, list.name === "ol" ? `${index + 1}.` : "•");
  });
}

function addPart(nodes: ChildNode[], parts: QuestionPart[], marker: string | null = null) {
  if (nodes.every(isBlank)) return;
  parts.push({ content: renderNodes(nodes), marker, is_heading: !marker && isHeading(nodes) });
}

function isBlank(node: ChildNode): boolean {
  if (isText(node)) return node.data.trim() === "";
  if (!isTag(node)) return true;
  return node.name !== "img" && node.childNodes.every(isBlank);
}

// LeetCode writes headings as bold paragraphs that end with a colon.
function isHeading(nodes: ChildNode[]) {
  const [node, ...others] = nodes.filter((node) => !isBlank(node));
  if (!isTag(node) || others.length > 0) return false;
  if (/^h[1-4]$/.test(node.name)) return true;

  const children = node.childNodes.filter((child) => !isBlank(child));
  const is_bold = children.every((child) => isTag(child) && ["strong", "b"].includes(child.name));
  return node.name === "p" && is_bold && getText(node).trim().endsWith(":");
}

function getText(node: ChildNode): string {
  if (isText(node)) return node.data;
  return isTag(node) ? node.childNodes.map(getText).join("") : "";
}

// The HTML comes from LeetCode, so only known tags and safe links reach the page.
function renderNodes(nodes: ChildNode[]): ReactNode[] {
  return nodes.map((node, index) => {
    if (isText(node)) return node.data;
    if (!isTag(node) || node.name === "script" || node.name === "style") return null;

    const children = no_text_tags.has(node.name) ? node.childNodes.filter(isTag) : node.childNodes;
    if (!allowed_tags.has(node.name)) return <Fragment key={index}>{renderNodes(children)}</Fragment>;
    if (node.name === "br") return <br key={index} />;
    if (node.name === "img") {
      return createElement("img", {
        key: index,
        src: getSafeURL(node.attribs.src),
        alt: node.attribs.alt ?? "",
      });
    }

    const link = node.name === "a" && { href: getSafeURL(node.attribs.href), target: "_blank", rel: "noreferrer" };
    return createElement(node.name, { key: index, ...link }, ...renderNodes(children));
  });
}

function getSafeURL(address = "") {
  const url = URL.parse(address, leetcode_url);
  return url && ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
}
