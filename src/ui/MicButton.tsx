export function MicButton({ on, level, onClick, label, disabled }: { on: boolean; level: number; onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button className={`mic ${on ? "mic-on" : ""}`} onClick={onClick} disabled={disabled} style={{ "--level": level } as React.CSSProperties}>
      <span className="mic-ring" aria-hidden="true" />
      <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">
        <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span>{label}</span>
    </button>
  );
}
