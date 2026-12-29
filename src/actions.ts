"use server";

import { redirect } from "next/navigation";
import { createWhiteboardSession, deleteWhiteboardSession } from "./api";

export async function startSession(question_slug: string) {
  const session = await createWhiteboardSession(question_slug);
  redirect(session ? `/sessions/${session.id}` : "/");
}

// Returns whether the session is gone, which includes sessions already deleted in another tab.
export async function deleteSession(id: string) {
  try {
    return (await deleteWhiteboardSession(id)) !== null;
  } catch (error) {
    console.error(error);
    return false;
  }
}
