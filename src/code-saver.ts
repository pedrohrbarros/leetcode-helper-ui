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
  private is_saving = false;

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

  async saveNow() {
    this.clearTimer();
    if (this.is_saving) return; // The loop below also saves what was added meanwhile.

    this.is_saving = true;
    while (this.unsaved_codes.size > 0 && !this.timer) {
      const [language, code] = this.unsaved_codes.entries().next().value!;
      this.unsaved_codes.delete(language);
      this.setStatus(language, "saving");

      const result = await sendCode(this.session_id, { part_index: this.part_index, language, code });
      const has_newer_code = this.unsaved_codes.has(language);
      if (!has_newer_code) this.setStatus(language, result);

      if (result === "failed" || result === "signed_out") {
        if (!has_newer_code) this.unsaved_codes.set(language, code);
        for (const unsaved_language of this.unsaved_codes.keys()) {
          this.setStatus(unsaved_language, result);
        }
        break;
      }
    }
    this.is_saving = false;
  }

  private setStatus(language: string, status: SaveStatus) {
    const status_by_language = { ...this.state.status_by_language, [language]: status };
    this.state = { ...this.state, status_by_language };
    this.listeners.forEach((listener) => listener());

    const is_saved = Object.values(status_by_language).every((status) => status === "saved");
    if (is_saved) window.removeEventListener("beforeunload", this.askBeforeClosing);
    else window.addEventListener("beforeunload", this.askBeforeClosing);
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
