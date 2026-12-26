/** A calendar file for the family's own calendar app. Nobody has to be asked for notifications, and we learn nothing. */
export const DAY_CODES = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"] as const;
export type DayCode = (typeof DAY_CODES)[number];

/** Spread through the week, because short and often beats long and rare. */
export const spread = (days: number): DayCode[] =>
  ([[], ["WE"], ["TU", "TH"], ["MO", "WE", "FR"], ["MO", "TU", "TH", "SA"], ["MO", "TU", "WE", "TH", "FR"], ["MO", "TU", "WE", "TH", "FR", "SA"], [...DAY_CODES]] as DayCode[][])[Math.max(1, Math.min(7, days))];

const two = (n: number) => String(n).padStart(2, "0");
const local = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;

/** `time` is "16:30". Times carry no zone, so practice stays after school when the family travels or clocks change. */
export function calendarFile(o: { days: DayCode[]; time: string; weeks: number; url: string; now: number; id: string }): string {
  const [h, m] = o.time.split(":").map(Number);
  // A repeating event has to begin on one of its own days, or calendars add an extra one.
  const start = new Date(o.now);
  start.setHours(h, m, 0, 0);
  for (let i = 0; i < 8 && (start.getTime() <= o.now || !o.days.includes(DAY_CODES[(start.getDay() + 6) % 7])); i++) start.setDate(start.getDate() + 1);
  const end = new Date(start);
  end.setMinutes(end.getMinutes() + 10);
  const stamp = new Date(o.now).toISOString().replace(/[-:]|\.\d+/g, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tui//Practice//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${o.id}@tui`, `DTSTAMP:${stamp}`, `DTSTART:${local(start)}`, `DTEND:${local(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${DAY_CODES.filter((d) => o.days.includes(d)).join(",")};COUNT=${o.days.length * o.weeks}`,
    // Calendars are often shared, so it doesn't say whose practice, or what for.
    "SUMMARY:Tui time", `DESCRIPTION:About ten minutes. Missing a day is fine.\\n${o.url}`, `URL:${o.url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Tui time", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", "",
  ].map((l) => l.replace(/(.{74})(?=.)/g, "$1\r\n ")).join("\r\n");
}
