import type { Item, Level, Sound } from "./types";

const w = (text: string, emoji?: string): Item => ({ text, emoji });

export const CONTENT: Record<Sound, Record<Level, Item[]>> = {
  r: {
    0: [{ text: "rrr", emoji: "🦁", speak: "er" }],
    1: [w("ree"), w("ray"), w("rye"), w("row"), w("roo")],
    2: [
      w("rabbit", "🐰"), w("rain", "🌧️"), w("ring", "💍"), w("robot", "🤖"), w("rocket", "🚀"), w("rose", "🌹"),
      w("run", "🏃"), w("rainbow", "🌈"), w("rice", "🍚"), w("raccoon", "🦝"), w("radio", "📻"), w("rock", "🪨"),
    ],
    3: [w("a big robot", "🤖"), w("my red hat", "🎩"), w("run to me", "🏃"), w("a wet rock", "🪨"), w("look, a rainbow", "🌈"), w("one gold ring", "💍"), w("hot rice", "🍚")],
    4: [
      w("The robot can jump.", "🤖"), w("We saw a rainbow today.", "🌈"), w("My dog likes to run.", "🐶"),
      w("The rabbit ate a leaf.", "🐰"), w("I put on a red hat.", "🎩"), w("Can we fly in a rocket?", "🚀"), w("The rain is so loud.", "🌧️"),
    ],
  },
  s: {
    0: [{ text: "sss", emoji: "🐍", speak: "hiss" }],
    1: [w("see"), w("say"), w("sigh"), w("so"), w("sue")],
    2: [
      w("sun", "☀️"), w("sock", "🧦"), w("soap", "🧼"), w("seal", "🦭"), w("soup", "🍲"), w("sad", "😢"),
      w("bus", "🚌"), w("house", "🏠"), w("mouse", "🐭"), w("salad", "🥗"), w("saw", "🪚"), w("goose", "🪿"),
    ],
    3: [w("a wet sock", "🧦"), w("my big bus", "🚌"), w("hot soup", "🍲"), w("a happy seal", "🦭"), w("a mouse in a hat", "🐭"), w("my new soap", "🧼"), w("a big hot sun", "☀️")],
    4: [
      w("I can ride a bus.", "🚌"), w("My sock got wet.", "🧦"), w("Mom made hot soup.", "🍲"), w("We all sat down.", "🪑"),
      w("I ate a big salad.", "🥗"), w("Can you see me?", "👀"), w("A mouse ran home.", "🐭"),
    ],
  },
  l: {
    0: [{ text: "lll", emoji: "🎶", speak: "la" }],
    1: [w("la"), w("lee"), w("lie"), w("low"), w("loo")],
    2: [w("lion", "🦁"), w("leaf", "🍃"), w("lemon", "🍋"), w("lock", "🔒"), w("light", "💡"), w("log", "🪵"), w("lips", "👄"), w("laptop", "💻")],
    3: [w("a big lion", "🦁"), w("a green leaf", "🍃"), w("my lemon", "🍋"), w("a hot light", "💡"), w("lock it up", "🔒")],
    4: [w("The lion is asleep.", "🦁"), w("I found a leaf.", "🍃"), w("Turn on the light.", "💡"), w("A lemon is sour.", "🍋"), w("Can you lock it?", "🔒")],
  },
  th: {
    0: [{ text: "thhh", emoji: "💨", speak: null }],
    1: [w("thaw"), w("thigh"), w("thin"), w("thud")],
    2: [w("thumb", "👍"), w("three", "3️⃣"), w("thunder", "⛈️"), w("bath", "🛁"), w("tooth", "🦷"), w("mouth", "👄"), w("think", "🤔"), w("moth", "🦋")],
    3: [w("my thumb", "👍"), w("three cats", "🐱"), w("a warm bath", "🛁"), w("a loose tooth", "🦷"), w("open your mouth", "👄")],
    4: [w("I hurt my thumb.", "👍"), w("My tooth fell out.", "🦷"), w("I heard thunder.", "⛈️"), w("He has three cats.", "🐱"), w("I think so too.", "🤔")],
  },
};

export const CUES: Record<Sound, { how: string; notThis: string }> = {
  r: {
    how: "Pull your tongue up and back. The sides touch your top back teeth.",
    notThis: "Lips stay soft. If they go round like a kiss, you will hear W.",
  },
  s: {
    how: "Close your teeth gently. Blow thin, cold air down the middle of your tongue.",
    notThis: "Keep your tongue behind the gate. If it peeks out, you will hear TH.",
  },
  l: {
    how: "Lift the tip of your tongue to the bump behind your top teeth, and hum.",
    notThis: "Lips stay still. If they move, you will hear W.",
  },
  th: {
    how: "Peek the tip of your tongue between your teeth and blow soft air.",
    notThis: "If your lip touches your teeth, you will hear F.",
  },
};

/**
 * True if `text` has exactly one place where the engine could hear the target. A phrase with two
 * R sounds could pass on the easier one, and "fish" could be mistaken for a bad S.
 * Used on our own lists in tests and on every AI-written item before a child sees it.
 */
export function hasOneTarget(sound: Sound, text: string): boolean {
  const t = text.toLowerCase().replace(/[^a-z' ]/g, "");
  const count = (re: RegExp) => (t.match(re) ?? []).length;
  switch (sound) {
    case "r":
      return count(/r+/g) === 1 && !/\bir|\bur/.test(t);
    case "s":
      return (
        count(/s+/g) === 1 &&
        !/sh|ch|th|ph|[jfvzx]|c[eiy]|g[ei]|tion|sure|sual/.test(t) &&
        // Written S that is said "z".
        !/\b(is|was|as|his|has|does|says|rose|nose|these|those|please|music|easy|busy|because)\b/.test(t) &&
        !/[aeioubdglmnrwy]s\b/.test(t.replace(/\b(bus|gas|yes|us|this)\b/g, "s"))
      );
    case "l":
      return count(/l+/g) === 1;
    case "th":
      return count(/th/g) === 1 && !/\b(the|this|that|they|them|then|there|these|those|than|mother|father|brother|with)\b/.test(t);
  }
}
