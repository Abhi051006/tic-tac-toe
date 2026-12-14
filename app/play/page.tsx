import { Suspense } from "react";
import { GameRoom } from "@/components/game/game-room";
import { AppShell } from "@/components/navigation/app-shell";

export default function PlayPage() {
  return (
    <AppShell>
      <main>
        <Suspense fallback={<div className="p-8 text-center text-sm font-bold text-[var(--muted)]">Loading game room...</div>}>
          <GameRoom />
        </Suspense>
      </main>
    </AppShell>
  );
}
