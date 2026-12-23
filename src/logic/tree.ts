import type { AppState } from "./types";

/**
 * Tui's tree. A finished activity opens one flower, whatever the score was. Nothing ever falls off: a reward a child
 * can lose punishes a sick day, and Canada's Children's Privacy Code (2026) names streaks as a way to exploit children.
 * There is a daily limit too, so the tree never asks for more practice than is good for a child.
 */
export const PER_VISITOR = 3;
export const DAILY_FLOWERS = 6;

/** Who comes to see the flowers, in order. */
export const VISITORS: { emoji: string; name: string; fact: string }[] = [
  { emoji: "🐝", name: "Bee", fact: "Bees do a wiggle dance to tell friends where flowers are." },
  { emoji: "🦋", name: "Butterfly", fact: "Butterflies taste with their feet." },
  { emoji: "🐞", name: "Ladybug", fact: "A ladybug can eat 50 tiny bugs in a day." },
  { emoji: "🐦", name: "Bluebird", fact: "Baby birds practice their songs, just like you." },
  { emoji: "🐿️", name: "Squirrel", fact: "Squirrels forget some nuts, and the nuts turn into trees." },
  { emoji: "🦎", name: "Lizard", fact: "Some lizards can walk on the ceiling." },
  { emoji: "🐌", name: "Snail", fact: "Snails can sleep for a very long time." },
  { emoji: "🦉", name: "Owl", fact: "Owls can turn their heads nearly all the way around." },
  { emoji: "🐸", name: "Frog", fact: "Frogs drink through their skin." },
  { emoji: "🦜", name: "Parrot", fact: "Parrots copy sounds they hear. So does Tui." },
  { emoji: "🐛", name: "Caterpillar", fact: "A caterpillar has about 4,000 muscles." },
  { emoji: "🦔", name: "Hedgehog", fact: "A baby hedgehog is called a hoglet." },
  { emoji: "🦇", name: "Bat", fact: "Bats find their way by listening." },
  { emoji: "🐢", name: "Turtle", fact: "Some turtles can breathe through their bottoms." },
  { emoji: "🦆", name: "Duck", fact: "Duck feathers keep the water out." },
  { emoji: "🌈", name: "Rainbow", fact: "From high up, a rainbow is a whole circle." },
];

export const visitorsFor = (flowers: number) => VISITORS.slice(0, Math.floor(flowers / PER_VISITOR));

const day = (t: number) => new Date(t).toDateString();

/** Adds a flower unless today's limit is reached. */
export function bloom(s: Pick<AppState, "tree">, now: number): Pick<AppState, "tree"> {
  const today = s.tree.day === day(now) ? s.tree.today : 0;
  if (today >= DAILY_FLOWERS) return { tree: s.tree };
  return { tree: { flowers: s.tree.flowers + 1, day: day(now), today: today + 1 } };
}

/** The visitor this flower brought, if it brought one. */
export const newVisitor = (before: number, after: number) =>
  after > before && after % PER_VISITOR === 0 ? VISITORS[after / PER_VISITOR - 1] ?? null : null;

export interface WeekDay { label: string; name: string; done: boolean; today: boolean; future: boolean }

/** This week, Monday first. A day counts if anything at all was practiced. */
export function week(s: Pick<AppState, "trials" | "talks" | "guesses">, now: number): WeekDay[] {
  const start = new Date(now);
  start.setHours(12, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const done = new Set([...s.trials, ...s.talks, ...s.guesses].map((x) => day(x.t)));
  return ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((name, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { label: name[0], name, done: done.has(d.toDateString()), today: day(now) === d.toDateString(), future: d.getTime() > now && day(now) !== d.toDateString() };
  });
}
