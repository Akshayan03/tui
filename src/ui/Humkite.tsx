export type Mood = "calm" | "listening" | "talking" | "happy" | "thinking";

/** The character. Its mouth is always visible because mouths are what this app is about. */
export function Humkite({ mood = "calm", size = 160 }: { mood?: Mood; size?: number }) {
  const mouth = {
    calm: <path d="M44 74c8 8 24 8 32 0" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />,
    happy: <path d="M40 70c4 22 36 22 40 0Z" fill="var(--ink)" />,
    listening: <circle cx="60" cy="77" r="6" fill="var(--ink)" />,
    thinking: <path d="M48 78h20" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />,
    talking: (
      <g className="humkite-mouth">
        <ellipse cx="60" cy="78" rx="14" ry="11" fill="var(--ink)" />
        <path d="M49 82c5-5 17-5 22 0-4 8-18 8-22 0Z" fill="#ffb3a1" />
      </g>
    ),
  }[mood];
  return (
    <svg className={`humkite humkite-${mood}`} viewBox="0 0 120 112" width={size} height={size * 0.93} aria-hidden="true">
      <g className="humkite-body">
        <path d="M60 8c29 0 46 20 46 47 0 29-17 45-46 45S14 84 14 55C14 28 31 8 60 8Z" fill="var(--coral)" />
        <path d="M30 34c6-9 14-13 22-14" fill="none" stroke="#ffc1b0" strokeWidth="6" strokeLinecap="round" />
        <g className="humkite-eyes" fill="var(--ink)">
          <circle cx="43" cy={mood === "thinking" ? 46 : 50} r="6.5" />
          <circle cx="77" cy={mood === "thinking" ? 46 : 50} r="6.5" />
        </g>
        {mouth}
      </g>
    </svg>
  );
}
