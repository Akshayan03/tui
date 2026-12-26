import { useState } from "react";
import { calendarFile, DAY_CODES, spread, type DayCode } from "../logic/reminders";
import { newId } from "../logic/store";
import { saveFile } from "./Backup";
import { Icon } from "./Icon";

const NAMES: Record<DayCode, [string, string]> = { MO: ["M", "Monday"], TU: ["T", "Tuesday"], WE: ["W", "Wednesday"], TH: ["T", "Thursday"], FR: ["F", "Friday"], SA: ["S", "Saturday"], SU: ["S", "Sunday"] };

export function Remind({ days: goal }: { days: number }) {
  const [days, setDays] = useState<DayCode[]>(() => spread(goal));
  const [time, setTime] = useState("16:30");
  const [added, setAdded] = useState(false);
  return (
    <form className="stack" onSubmit={(e) => {
      e.preventDefault();
      void saveFile(calendarFile({ days, time, weeks: 10, url: `${location.origin}/`, now: Date.now(), id: newId() }), "tui-time.ics", "text/calendar").then(() => setAdded(true)).catch(() => {});
    }}>
      <div className="day-picks" role="group" aria-label="Practice days">
        {DAY_CODES.map((d) => (
          <button type="button" key={d} aria-pressed={days.includes(d)} aria-label={NAMES[d][1]} onClick={() => (setAdded(false), setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d]))}>{NAMES[d][0]}</button>
        ))}
      </div>
      <div className="row end">
        <label className="field">Time<input type="time" required value={time} onChange={(e) => (setTime(e.target.value), setAdded(false))} /></label>
        <button className="btn" disabled={!days.length}><Icon name="bell" /> Add to calendar</button>
      </div>
      <p className="muted" role="status">{added ? "Open the file to add it. Your calendar does the reminding." : "Ten weeks of reminders in your own calendar. They say “Tui time” and nothing about your child."}</p>
    </form>
  );
}
