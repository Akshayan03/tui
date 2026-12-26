import { describe, expect, it } from "vitest";
import { calendarFile, DAY_CODES, spread } from "../src/logic/reminders";

// A Saturday evening
const now = new Date(2026, 11, 26, 18).getTime();
const make = (days: (typeof DAY_CODES)[number][], time = "16:30") => calendarFile({ days, time, weeks: 10, url: "https://tui.test/", now, id: "x" });
const line = (file: string, name: string) => file.split("\r\n").find((l) => l.startsWith(name));

describe("calendar reminders", () => {
  it("begins on the next chosen day, never today if the time has passed", () => {
    expect(line(make(["MO", "WE", "FR"]), "DTSTART")).toBe("DTSTART:20261228T163000");
    expect(line(make(["SA"]), "DTSTART")).toBe("DTSTART:20270102T163000");
    expect(line(make(["SA"], "19:05"), "DTSTART")).toBe("DTSTART:20261226T190500");
  });
  it("repeats in week order and stops after ten weeks", () => {
    expect(line(make(["FR", "MO"]), "RRULE")).toBe("RRULE:FREQ=WEEKLY;BYDAY=MO,FR;COUNT=20");
  });
  it("keeps to the shape calendar apps insist on", () => {
    const file = make([...DAY_CODES]);
    expect(file.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(file.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/);
    expect(line(file, "DTSTAMP")).toMatch(/^DTSTAMP:\d{8}T\d{6}Z$/);
    const url = `https://${"long-".repeat(20)}name.example/`;
    const long = calendarFile({ days: ["MO"], time: "08:00", weeks: 10, url, now, id: "x" });
    for (const l of long.split("\r\n")) expect(l.length).toBeLessThanOrEqual(75);
    expect(long.replaceAll("\r\n ", "")).toContain(`URL:${url}\r\n`);
  });
  it("offers as many days as the homework asks for", () => {
    for (let n = 1; n <= 7; n++) expect(new Set(spread(n)).size).toBe(n);
    expect(spread(3)).toEqual(["MO", "WE", "FR"]);
  });
});
