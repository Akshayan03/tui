import type { Sound } from "./sounds";

export interface Word { text: string; emoji: string }
/** Two real words that differ only in the sound being practiced, so mixing them up changes the meaning. */
export interface Pair { target: Word; other: Word }

const pairs = (text: string): Pair[] =>
  text.split("|").map((p) => {
    const [target, other] = p.split("~").map((w) => {
      const at = w.lastIndexOf(" ");
      return { text: w.slice(0, at), emoji: w.slice(at + 1) };
    });
    return { target, other };
  });

/**
 * The Guess Game's words. The wrong half of each pair is what the word turns into with the usual change:
 * T for K makes "key" into "tea". Sounds with no good picturable pairs are left out.
 */
export const PAIRS: Partial<Record<Sound, Pair[]>> = {
  r: pairs("ring 💍~wing 🪽|rail 🛤️~whale 🐳|run 🏃~one 1️⃣|rake 🍂~wake ⏰"),
  s: pairs("sea 🌊~tea 🍵|sink 🚰~think 🤔|mouse 🐭~mouth 👄|sick 🤒~tick ✔️"),
  l: pairs("light 💡~white ⬜|line 📏~wine 🍷|lake 🏞️~wake ⏰|leap 🐸~weep 😭"),
  th: pairs("three 3️⃣~free 🆓|thin 🥢~fin 🦈|thirst 🥵~first 🥇"),
  sh: pairs("ship 🚢~sip 🥤|sheet 🛏️~seat 💺|shock ⚡~sock 🧦|shell 🐚~sell 💰"),
  ch: pairs("chip 🍟~ship 🚢|chop 🪓~shop 🛍️|watch ⌚~wash 🧼|chew 🍬~shoe 👟"),
  k: pairs("key 🔑~tea 🍵|cape 🦸~tape 📼|cool 😎~tool 🔨|knock 🚪~knot 🪢"),
  g: pairs("gate 🚪~date 📅|gear ⚙️~deer 🦌|bug 🐛~bud 🌱|go 🟢~dough 🍞"),
  f: pairs("fan 🪭~pan 🍳|four 4️⃣~pour 🫗|fork 🍴~pork 🥓|fin 🦈~pin 📌"),
  v: pairs("vest 🦺~best 🏆|van 🚐~ban 🚫|vote 🗳️~boat ⛵|very 💯~berry 🍓"),
  z: pairs("zip 🤐~sip 🥤|eyes 👀~ice 🧊|peas 🫛~peace ☮️|buzz 🐝~bus 🚌"),
  j: pairs("jog 🏃~dog 🐶|jeep 🚙~deep 🌊|jump 🤸~dump 🗑️|jig 💃~dig ⛏️"),
  p: pairs("pear 🍐~bear 🐻|pig 🐷~big 🐘|pea 🫛~bee 🐝|cap 🧢~cab 🚕"),
  t: pairs("tea 🍵~key 🔑|tape 📼~cape 🦸|knot 🪢~knock 🚪|tool 🔨~cool 😎"),
  ng: pairs("wing 🪽~win 🏆|fang 🧛~fan 🪭|bang 💥~ban 🚫"),
  h: pairs("hair 💇~air 💨|hill ⛰️~ill 🤒|heat 🔥~eat 🍽️"),
  blends: pairs("snail 🐌~nail 💅|stop 🛑~top 🔝|train 🚆~rain 🌧️|clap 👏~cap 🧢|snow ❄️~no ❌"),
  ends: pairs("moon 🌙~moo 🐮|seed 🌱~sea 🌊|boat ⛵~bow 🎀|team ⚽~tea 🍵|bike 🚲~buy 💵"),
};

export const hasPairs = (s: Sound): boolean => PAIRS[s] !== undefined;

export interface Turn extends Pair { secret: Word }
/** Six turns. Two or three use the other word, so a grown-up can't win by always picking the one being practiced. */
export const TURNS = 6;

export function dealTurns(sound: Sound, random: () => number = Math.random): Turn[] {
  const all = PAIRS[sound]!;
  const shuffled = <T,>(xs: T[]) => xs.map((x) => [random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const others = random() < 0.5 ? 2 : 3;
  const which = shuffled(Array.from({ length: TURNS }, (_, i) => i >= others));
  // Every pair comes up before one repeats, and never twice in a row.
  const order: Pair[] = [];
  while (order.length < TURNS) {
    const next = shuffled(all);
    if (next[0] === order.at(-1)) next.push(next.shift()!);
    order.push(...next);
  }
  return order.slice(0, TURNS).map((p, i) => ({ ...p, secret: which[i] ? p.target : p.other }));
}

export type Heard = "target" | "other" | "unsure";

/** Only turns where the child tried the practiced sound say anything about it. "Couldn't tell" counts as not understood. */
export function tally(turns: { turn: Turn; heard: Heard }[]): { right: number; total: number } {
  const tried = turns.filter((t) => t.turn.secret === t.turn.target);
  return { right: tried.filter((t) => t.heard === "target").length, total: tried.length };
}
