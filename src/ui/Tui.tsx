export type Mood = "calm" | "listening" | "talking" | "happy" | "thinking";

/** Tui, after New Zealand's tūī: dark blue-green, with two white tufts at the throat. The beak always shows what it is doing, because this app is about talking. */
export function Tui({ mood = "calm", size = 160 }: { mood?: Mood; size?: number }) {
  const open = mood === "happy" || mood === "talking";
  const look = mood === "thinking" ? -3 : 0;
  return (
    <svg className={`tui tui-${mood}`} viewBox="0 0 120 112" width={size} height={size * 0.93} aria-hidden="true">
      <path d="M50 98v9m-6 1 6-3 6 3M70 98v9m-6 1 6-3 6 3" fill="none" stroke="var(--beak-low)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <g className="tui-body">
        <path d="M92 74 117 84c2 1 1 5-1 5l-28 3Z" fill="var(--wing)" />
        <path d="M60 14c27 0 42 18 42 43 0 28-17 43-42 43S18 85 18 57c0-25 15-43 42-43Z" fill="var(--bird)" />
        <path d="M52 17c-2-7 2-11 5-12 0 3 1 5 3 6 2-3 5-4 8-3-3 2-4 5-4 9Z" fill="var(--wing)" />
        <path d="M60 58c21 0 31 9 31 20 0 13-13 20-31 20S29 91 29 78c0-11 10-20 31-20Z" fill="var(--breast)" />
        <path d="M37 76v5M41 85v5M83 76v5M79 85v5" stroke="var(--sheen)" strokeWidth="3" strokeLinecap="round" />
        <path className="tui-wing left" d="M20 56c-9 8-11 21-4 32 8-3 14-13 13-26Z" fill="var(--wing)" />
        <path className="tui-wing right" d="M100 56c9 8 11 21 4 32-8-3-14-13-13-26Z" fill="var(--wing)" />
        <path d="M31 36c4-5 11-7 17-5M89 36c-4-5-11-7-17-5" fill="none" stroke="var(--sheen)" strokeWidth="4.5" strokeLinecap="round" />
        {/* The throat tufts hang below the beak, close together, so an open beak never hides them. */}
        <path d="M59 71c-6-2-13 1-13 8 0 6 5 9 9 7 4-1 5-7 1-8M61 71c6-2 13 1 13 8 0 6-5 9-9 7-4-1-5-7-1-8" fill="#fff" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M56 78c-3-1-5 2-3 4M64 78c3-1 5 2 3 4" fill="none" stroke="var(--sky-deep)" strokeWidth="1.8" strokeLinecap="round" />
        <g className="tui-eyes">
          <circle cx="42" cy="47" r="10" fill="#fff" />
          <circle cx="78" cy="47" r="10" fill="#fff" />
          <circle cx="42" cy={47 + look} r="6.5" fill="var(--ink)" />
          <circle cx="78" cy={47 + look} r="6.5" fill="var(--ink)" />
          <circle cx="44.2" cy={44.6 + look} r="2" fill="#fff" />
          <circle cx="80.2" cy={44.6 + look} r="2" fill="#fff" />
        </g>
        {open ? (
          <>
            <g className="tui-mouth">
              <path d="M48 56h24c0 11-6 19-12 19s-12-8-12-19Z" fill="var(--beak-low)" />
              <path d="M51.5 56h17c0 8-4 13-8.5 13s-8.5-5-8.5-13Z" fill="var(--ink)" />
              <path d="M54.5 64c3-3 8-3 11 0-1 3-3 5-5.5 5s-4.5-2-5.5-5Z" fill="#ff9d86" />
            </g>
            <path d="M46 57c3-8 9-12 14-12s11 4 14 12c-9-3-19-3-28 0Z" fill="var(--beak)" />
          </>
        ) : (
          <>
            <path d="M49 57h22c-2 7-7 11-11 11s-9-4-11-11Z" fill="var(--beak-low)" />
            <path d="M47 58c3-8 8-12 13-12s10 4 13 12c-9 2-17 2-26 0Z" fill="var(--beak)" />
          </>
        )}
      </g>
    </svg>
  );
}
