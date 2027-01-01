import { useEffect, useState, useSyncExternalStore } from "react";
import type { Language, PartCode } from "./api";
import { getCodeSaver } from "./code-saver";

type UseCodeOptions = {
  session_id: string;
  part_index: number;
  codes: PartCode[];
  languages: Language[];
  language: Language;
  empty_code?: string; // Shown until the user writes something
};

// Loads and saves the code of one code window. Returns the props that CodeWindow needs.
export function useCode({
  session_id,
  part_index,
  codes,
  languages,
  language,
  empty_code = "",
}: UseCodeOptions) {
  const [code_saver] = useState(() =>
    getCodeSaver(
      session_id,
      part_index,
      codes.filter((code) => code.part_index === part_index),
    ),
  );
  const { code_by_language, status_by_language } = useSyncExternalStore(
    code_saver.subscribe,
    code_saver.getState,
    code_saver.getState,
  );

  // Saves right away when the user leaves the page or switches tabs.
  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") code_saver.saveNow();
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      code_saver.saveNow();
    };
  }, [code_saver]);

  return {
    languages_with_code: languages.filter(({ slug }) => code_by_language[slug]?.trim()),
    code: code_by_language[language.slug] ?? empty_code,
    onCodeChange: (code: string) => code_saver.saveLater(language.slug, code),
    save_status: status_by_language[language.slug],
    onSaveRetry: () => {
      code_saver.saveNow();
    },
  };
}
