import { useState } from "react";
import { BottomNav, type Tab } from "./components/BottomNav.tsx";
import { DogsScreen } from "./components/DogsScreen.tsx";
import { ListenScreen } from "./components/ListenScreen.tsx";
import { LogScreen } from "./components/LogScreen.tsx";
import { useLibrary } from "./hooks/useLibrary.ts";

export default function App() {
  const library = useLibrary();
  const [tab, setTab] = useState<Tab>("listen");

  return (
    <div className="min-h-dvh bg-paper-deep text-ink">
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-paper px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:shadow-[0_20px_60px_rgba(44,33,24,0.08)]">
        <main className="flex-1">
          {tab === "listen" && <ListenScreen library={library} />}
          {tab === "dogs" && <DogsScreen library={library} />}
          {tab === "log" && <LogScreen library={library} />}
        </main>
      </div>
      <BottomNav tab={tab} onChange={setTab} />
    </div>
  );
}
