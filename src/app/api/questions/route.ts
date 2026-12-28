import type { NextRequest } from "next/server";
import { searchQuestions } from "@/api";

// Lets the autocomplete search from the browser, which can't read the session cookie.
export async function GET(request: NextRequest) {
  const text = request.nextUrl.searchParams.get("text")?.trim();
  if (!text) return Response.json([]);

  try {
    const questions = await searchQuestions(text);
    return questions ? Response.json(questions) : new Response(null, { status: 401 });
  } catch (error) {
    console.error(error);
    return new Response(null, { status: 502 });
  }
}
