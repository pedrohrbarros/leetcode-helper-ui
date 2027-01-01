import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { config } from "./config";

export type WhiteboardSession = {
  id: string;
  question_slug: string;
  question_title: string;
  created_at: string;
  updated_at: string;
};

export type Question = {
  id: string;
  title: string;
  slug: string;
  difficulty: string;
  paid_only: boolean;
  tags: string[];
};

export type Language = {
  name: string;
  slug: string;
  starting_code: string;
};

type Param = {
  name: string;
  type: string; // Such as "integer[]" or "ListNode"
};

// Describes what the user must write, so the examples can be run against it.
export type Signature =
  | {
      kind: "function";
      name: string;
      params: Param[];
      return_type: string;
      output_param: number | null; // The answer is this parameter, changed by the function
      returns_output_size: boolean; // Only the first items of that parameter are the answer
    }
  | {
      kind: "class";
      name: string;
      constructor_params: Param[];
      methods: { name: string; params: Param[]; return_type: string }[];
    };

export type PartCode = {
  part_index: number;
  language: string;
  code: string;
};

export type SessionWithQuestion = WhiteboardSession & {
  question: Question & {
    link: string;
    description_html: string | null;
    hints: string[];
    languages: Language[];
    example_inputs: string[];
    signature: Signature | null; // null when the examples can't be run
  };
  codes: PartCode[]; // Latest first
};

// These functions return null when the user isn't signed in.

export function getWhiteboardSessions() {
  return request<WhiteboardSession[]>("/whiteboard-sessions");
}

export function getWhiteboardSession(id: string) {
  return request<SessionWithQuestion>(`/whiteboard-sessions/${encodeURIComponent(id)}`);
}

export function searchQuestions(text: string) {
  return request<Question[]>(`/questions/search?${new URLSearchParams({ text })}`);
}

export function createWhiteboardSession(question_slug: string) {
  return request<WhiteboardSession>("/whiteboard-sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question_slug }),
  });
}

export function deleteWhiteboardSession(id: string) {
  return request<{ deleted: boolean }>(`/whiteboard-sessions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function savePartCode(session_id: string, part_code: PartCode) {
  return request<{ saved: true }>(`/whiteboard-sessions/${encodeURIComponent(session_id)}/codes`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(part_code),
  });
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T | null> {
  const session_cookie = (await cookies()).get("session");
  if (!session_cookie) return null;

  const response = await fetch(`${config.api_url}${path}`, {
    ...options,
    headers: { ...options.headers, cookie: `session=${session_cookie.value}` },
  });
  if (response.status === 401) return null;
  if (response.status === 404 || response.status === 422) notFound();
  if (!response.ok) throw new Error(`The backend answered ${path} with HTTP ${response.status}`);
  return response.json();
}
