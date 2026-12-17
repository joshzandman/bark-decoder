export type Tab = "listen" | "dogs" | "log";

const TABS: { id: Tab; label: string }[] = [
  { id: "listen", label: "Listen" },
  { id: "dogs", label: "Dogs" },
  { id: "log", label: "Log" },
];

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 mx-auto flex w-full max-w-[480px] border-t border-line bg-surface/95 px-2 pt-2 backdrop-blur pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      aria-label="Primary"
    >
      {TABS.map((item) => {
        const selected = tab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`min-h-11 flex-1 rounded-2xl text-sm font-semibold ${
              selected ? "bg-paper-deep text-ink" : "text-ink-soft"
            }`}
            aria-current={selected ? "page" : undefined}
            onClick={() => onChange(item.id)}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
