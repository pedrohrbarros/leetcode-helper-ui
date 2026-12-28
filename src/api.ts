import { cookies } from "next/headers";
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

// These functions return null when the user isn't signed in.

export function getWhiteboardSessions() {
  return request<WhiteboardSession[]>("/whiteboard-sessions");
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

async function request<T>(path: string, options: RequestInit = {}): Promise<T | null> {
  const session_cookie = (await cookies()).get("session");
  if (!session_cookie) return null;

  const response = await fetch(`${config.api_url}${path}`, {
    ...options,
    headers: { ...options.headers, cookie: `session=${session_cookie.value}` },
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`The backend answered ${path} with HTTP ${response.status}`);
  return response.json();
}
