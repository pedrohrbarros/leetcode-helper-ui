import { Suspense } from "react";
import { getWhiteboardSessions } from "@/api";
import { SignIn } from "@/components/sign-in";
import { Workspace } from "@/components/workspace";

export default function HomePage() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const sessions = await getWhiteboardSessions();
  return sessions ? <Workspace sessions={sessions} /> : <SignIn />;
}
