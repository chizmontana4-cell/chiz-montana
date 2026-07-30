import { useEffect, useState } from "react";

function parts(target: number) {
  const diff = Math.max(0, target - Date.now());
  return {
    d: Math.floor(diff / 86400000),
    h: Math.floor((diff / 3600000) % 24),
    m: Math.floor((diff / 60000) % 60),
    s: Math.floor((diff / 1000) % 60),
    done: diff === 0,
  };
}

export function Countdown({ date }: { date: string }) {
  const target = new Date(date).getTime();
  const [t, setT] = useState(() => parts(target));

  useEffect(() => {
    const id = setInterval(() => setT(parts(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  if (t.done) return <span className="text-xs uppercase tracking-widest text-muted-foreground">Happening now</span>;

  const cells: [number, string][] = [
    [t.d, "Days"],
    [t.h, "Hrs"],
    [t.m, "Min"],
    [t.s, "Sec"],
  ];

  return (
    <div className="flex gap-2">
      {cells.map(([v, label]) => (
        <div key={label} className="min-w-14 rounded-lg border border-border bg-secondary/50 px-2 py-1.5 text-center">
          <div className="display text-lg leading-none text-primary tabular-nums">{v.toString().padStart(2, "0")}</div>
          <div className="mt-1 text-[9px] uppercase tracking-widest text-muted-foreground">{label}</div>
        </div>
      ))}
    </div>
  );
}