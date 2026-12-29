import type { PartCode } from "./api";

export type SaveStatus = "saving" | "saved" | "failed" | "signed_out" | "too_long";
type SaveResult = Exclude<SaveStatus, "saving">;

const typing_pause_ms = 1000;
const max_code_length = 50_000; // The backend's limit
const save_timeout_ms = 60_000; // The backend can take a while to wake up after being idle

type CodeState = {
  code_by_language: Record<string, string>;
  status_by_language: Record<string, SaveStatus>; // Only languages changed in this tab
};

// Keeps the code of one part of the question and saves it, one request at a time, so an older version
// never replaces a newer one.
export class CodeSaver {
  private readonly session_id: string;
  private readonly part_index: number;
  private state: CodeState;
  private readonly listeners = new Set<() => void>();
  private readonly unsaved_codes = new Map<string, string>(); // By language
  private timer: ReturnType<typeof setTimeout> | null = null;
  private current_save: Promise<void> | null = null;
  private is_discarded = false;

  constructor(session_id: string, part_index: number, saved_codes: PartCode[]) {
    this.session_id = session_id;
    this.part_index = part_index;
    this.state = {
      code_by_language: Object.fromEntries(saved_codes.map(({ language, code }) => [language, code])),
      status_by_language: {},
    };
  }

  // These two let React follow the changes, through useSyncExternalStore.
  getState = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  // Saves when the user stops typing.
  saveLater(language: string, code: string) {
    this.unsaved_codes.set(language, code);
    this.state = {
      ...this.state,
      code_by_language: { ...this.state.code_by_language, [language]: code },
    };
    this.setStatus(language, "saving");
    this.clearTimer();
    this.timer = setTimeout(() => this.saveNow(), typing_pause_ms);
  }

  saveNow() {
    this.clearTimer();
    // A save in progress also picks up what was added meanwhile.
    this.current_save ??= this.saveUnsavedCodes().finally(() => {
      this.current_save = null;
    });
    return this.current_save;
  }

  hasUnsavedCode() {
    return Object.values(this.state.status_by_language).some((status) => status !== "saved");
  }

  // Forgets the unsaved code, so the browser no longer asks before closing the tab.
  discard() {
    this.is_discarded = true;
    this.clearTimer();
    this.unsaved_codes.clear();
    window.removeEventListener("beforeunload", this.askBeforeClosing);
  }

  private async saveUnsavedCodes() {
    while (this.unsaved_codes.size > 0 && !this.timer) {
      const [language, code] = this.unsaved_codes.entries().next().value!;
      this.unsaved_codes.delete(language);
      this.setStatus(language, "saving");

      const result = await sendCode(this.session_id, { part_index: this.part_index, language, code });
      if (this.is_discarded) return;
      const has_newer_code = this.unsaved_codes.has(language);
      if (!has_newer_code) this.setStatus(language, result);

      if (result === "failed" || result === "signed_out") {
        if (!has_newer_code) this.unsaved_codes.set(language, code);
        for (const unsaved_language of this.unsaved_codes.keys()) {
          this.setStatus(unsaved_language, result);
        }
        return;
      }
    }
  }

  private setStatus(language: string, status: SaveStatus) {
    const status_by_language = { ...this.state.status_by_language, [language]: status };
    this.state = { ...this.state, status_by_language };
    this.listeners.forEach((listener) => listener());

    if (this.hasUnsavedCode()) window.addEventListener("beforeunload", this.askBeforeClosing);
    else window.removeEventListener("beforeunload", this.askBeforeClosing);
  }

  private askBeforeClosing = (event: BeforeUnloadEvent) => event.preventDefault();

  private clearTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}

const code_savers = new Map<string, CodeSaver>();

// Returns the same saver while the tab is open. The browser's Back button can bring back an old copy of
// the page, whose `saved_codes` are out of date, so the code kept here comes first.
export function getCodeSaver(session_id: string, part_index: number, saved_codes: PartCode[]) {
  // The server handles many users, so it must not keep anyone's code.
  if (typeof window === "undefined") return new CodeSaver(session_id, part_index, saved_codes);

  const key = `${session_id}/${part_index}`;
  const code_saver = code_savers.get(key) ?? new CodeSaver(session_id, part_index, saved_codes);
  code_savers.set(key, code_saver);
  return code_saver;
}

// Returns false when some code couldn't be saved.
export async function saveAllCode() {
  const all_savers = [...code_savers.values()];
  await Promise.all(all_savers.map((code_saver) => code_saver.saveNow()));
  return !all_savers.some((code_saver) => code_saver.hasUnsavedCode());
}

// Forgets the code of one session, or of all of them.
export function discardCode(session_id?: string) {
  for (const [key, code_saver] of code_savers) {
    if (session_id && !key.startsWith(`${session_id}/`)) continue;
    code_saver.discard();
    code_savers.delete(key);
  }
}

async function sendCode(session_id: string, part_code: PartCode): Promise<SaveResult> {
  if (part_code.code.length > max_code_length) return "too_long";

  const body = JSON.stringify(part_code);
  try {
    const response = await fetch(`/api/sessions/${session_id}/codes`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body,
      // Lets the request finish after the tab closes. Browsers only allow it up to 64 KB.
      keepalive: body.length < 20_000,
      signal: AbortSignal.timeout(save_timeout_ms),
    });
    if (response.status === 401) return "signed_out";
    return response.ok ? "saved" : "failed";
  } catch {
    return "failed";
  }
}
