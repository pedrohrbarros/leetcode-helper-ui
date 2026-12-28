import { cookies } from "next/headers";
import { config } from "./config";

export type WhiteboardSession = {
  id: string;
  question_slug: string;
  question_title: string;
  created_at: string;
  updated_at: string;
};

// Returns null when the user isn't signed in.
export async function getWhiteboardSessions(): Promise<WhiteboardSession[] | null> {
  const session_cookie = (await cookies()).get("session");
  if (!session_cookie) return null;

  const response = await fetch(`${config.api_url}/whiteboard-sessions`, {
    headers: { cookie: `session=${session_cookie.value}` },
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Could not load the sessions: HTTP ${response.status}`);
  return response.json();
}
