"use server";

import { redirect } from "next/navigation";
import { createWhiteboardSession } from "./api";

export async function startSession(question_slug: string) {
  await createWhiteboardSession(question_slug);
  redirect("/");
}
