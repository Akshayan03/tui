import type { WeekDay } from "../logic/tree";
import { Icon } from "./Icon";

/** The week as seven dots. An empty day is just empty: no crosses, no broken chain. */
export function Week({ days, goal }: { days: WeekDay[]; goal?: number }) {
  const done = days.filter((d) => d.done).length;
  return (
    <div className="week-wrap">
      <ol className="week" aria-label={`Practiced on ${done} ${done === 1 ? "day" : "days"} this week`}>
        {days.map((d) => (
          <li key={d.name} className={`${d.done ? "done" : ""} ${d.today ? "today" : ""}`}>
            <span className="sr">{d.name}{d.done ? ", practiced" : ""}</span>
            <span aria-hidden="true" className="dot">{d.done && <Icon name="check" size={18} />}</span>
            <span aria-hidden="true">{d.label}</span>
          </li>
        ))}
      </ol>
      {goal !== undefined && <span className="muted">{done >= goal ? "Goal met" : `${done} of ${goal} days`}</span>}
    </div>
  );
}
