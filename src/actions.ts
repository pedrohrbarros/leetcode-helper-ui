"use server";

import { redirect } from "next/navigation";
import { createWhiteboardSession } from "./api";

export async function startSession(question_slug: string) {
  const session = await createWhiteboardSession(question_slug);
  redirect(session ? `/sessions/${session.id}` : "/");
}
