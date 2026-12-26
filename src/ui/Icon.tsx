/** One small set of line icons, so buttons can say less. Always paired with text or an aria-label on the button. */
const PATHS = {
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  close: "M6 6l12 12M18 6L6 18",
  play: "M8 5.5v13l10.5-6.5z",
  ear: "M8 20c2.5 0 3-2 3.6-3.6.8-2 3.9-3 3.9-7A5.5 5.5 0 0 0 4.500 9.400M8 9.400a2.200 2.200 0 0 1 4.300 0c0 1.700-2 2-2 3.600",
  family: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.500 19c0-3.300 2.400-5.500 5.500-5.500s5.500 2.200 5.500 5.500M17 12.500a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600ZM16 15c3 0 5.500 1.500 5.500 4",
  clipboard: "M9 4.500h6v3H9zM9 6H6v14h12V6h-3M9 12h6M9 15.500h4",
  share: "M12 15V4M8 7.500 12 3.500l4 4M5 12v8h14v-8",
  copy: "M9 9h10v11H9zM15 9V4.500H5V15.500h4",
  print: "M7 9V4h10v5M7 17H4.500V9h15v8H17M7 14h10v6H7z",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  check: "M5 12.500l4.500 4.500L19 7.500",
  eye: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  trash: "M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13",
  save: "M12 4v11M8 11.500l4 4 4-4M5 20h14",
  open: "M4 18V6h6l2 2.500h8V18z",
  phone: "M7.500 3.500h9v17h-9zM11 17.500h2",
  bell: "M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10.500 20.500h3",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z",
  again: "M19 12a7 7 0 1 1-2.200-5.100M19 4v4h-4",
} as const;
export type IconName = keyof typeof PATHS;

export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => (
  <svg className="icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill={name === "play" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d={PATHS[name]} />
  </svg>
);
