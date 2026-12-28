import type { NextRequest } from "next/server";
import { savePartCode } from "@/api";

// The code windows save through here, because only this server can read the session cookie.
export async function PUT(request: NextRequest, { params }: RouteContext<"/api/sessions/[id]/codes">) {
  const { id } = await params;
  const result = await savePartCode(id, await request.json());
  if (!result) return Response.json({ error: "Sign in to continue" }, { status: 401 });
  return Response.json(result);
}
