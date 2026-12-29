"use client";

import { HighlightStyle, LanguageDescription, syntaxHighlighting } from "@codemirror/language";
import { languages as editor_languages } from "@codemirror/language-data";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import CodeMirror, { type Extension } from "@uiw/react-codemirror";
import { useEffect, useState } from "react";
import type { Language } from "@/api";

// LeetCode languages whose names the editor doesn't know.
const editor_names: Record<string, string> = {
  python3: "Python",
  pythondata: "Python",
  golang: "Go",
  racket: "Scheme",
  mssql: "MS SQL",
  oraclesql: "PLSQL",
};

const theme = [
  EditorView.theme(
    {
      "&": { backgroundColor: "var(--background)", color: "var(--text)", fontSize: "0.875rem" },
      "&.cm-focused": { outline: "none" },
      ".cm-scroller": { fontFamily: "var(--font-mono), monospace", lineHeight: "1.6" },
      ".cm-content": { caretColor: "var(--green)" },
      ".cm-cursor": { borderLeftColor: "var(--green)" },
      ".cm-gutters": {
        backgroundColor: "var(--background)",
        color: "var(--text-muted)",
        border: "none",
      },
      ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "var(--surface)" },
    },
    { dark: true },
  ),
  syntaxHighlighting(
    HighlightStyle.define([
      { tag: [tags.keyword, tags.operatorKeyword, tags.modifier], color: "var(--green)" },
      { tag: [tags.string, tags.regexp], color: "#f2d479" },
      { tag: [tags.number, tags.bool, tags.null], color: "#f5a97f" },
      { tag: [tags.typeName, tags.className], color: "#7fd6e8" },
      { tag: tags.function(tags.variableName), color: "#b9f5d0" },
      { tag: tags.comment, color: "var(--text-muted)", fontStyle: "italic" },
    ]),
  ),
];

type CodeEditorProps = {
  language: Language;
  code: string;
  onCodeChange: (code: string) => void;
  is_full_height: boolean;
};

export default function CodeEditor({
  language,
  code,
  onCodeChange,
  is_full_height,
}: CodeEditorProps) {
  // A window that the user opened grows with the code and is ready to type in.
  const size = is_full_height
    ? { height: "100%", style: { height: "100%" } }
    : { minHeight: "10rem", maxHeight: "30rem", autoFocus: true };

  const [language_support, setLanguageSupport] = useState<Extension>([]);

  useEffect(() => {
    const name = editor_names[language.slug] ?? language.name;
    // Some languages, such as Elixir, have no highlighting but can still be written.
    LanguageDescription.matchLanguageName(editor_languages, name, false)
      ?.load()
      .then(setLanguageSupport, console.error);
  }, [language]);

  return (
    <CodeMirror
      aria-label={`${language.name} code`}
      value={code}
      onChange={onCodeChange}
      extensions={[theme, language_support]}
      theme="none"
      indentWithTab
      {...size}
    />
  );
}
