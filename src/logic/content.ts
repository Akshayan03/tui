import { INFO } from "./sounds";
import type { Item, Level, Sound } from "./types";

/** "pig 🐷|pie 🥧" is easier to read and check than sixty objects. */
const list = (text: string): Item[] =>
  text.split("|").map((x) => {
    const at = x.lastIndexOf(" ");
    return /[^\x20-\x7e]/.test(x.slice(at + 1)) ? { text: x.slice(0, at), emoji: x.slice(at + 1) } : { text: x };
  });
/** `alone` is the sound by itself: what is written, a picture, and what the device says. */
const set = (alone: Item | Item[], syllables: string, words: string, phrases: string, sentences: string): Record<Level, Item[]> =>
  ({ 0: Array.isArray(alone) ? alone : [alone], 1: list(syllables), 2: list(words), 3: list(phrases), 4: list(sentences) });

export const CONTENT: Record<Sound, Record<Level, Item[]>> = {
  r: set({ text: "rrr", emoji: "🦁", speak: "er" }, "ree|ray|rye|row|roo",
    "rabbit 🐰|rain 🌧️|ring 💍|robot 🤖|rocket 🚀|rose 🌹|run 🏃|rainbow 🌈|rice 🍚|raccoon 🦝|radio 📻|rock 🪨",
    "a big robot 🤖|my red hat 🎩|run to me 🏃|a wet rock 🪨|look, a rainbow 🌈|one gold ring 💍|hot rice 🍚",
    "The robot can jump. 🤖|We saw a rainbow today. 🌈|My dog likes to run. 🐶|The rabbit ate a leaf. 🐰|I put on a red hat. 🎩|Can we fly in a rocket? 🚀|The rain is so loud. 🌧️"),
  s: set({ text: "sss", emoji: "🐍", speak: "hiss" }, "see|say|sigh|so|sue",
    "sun ☀️|sock 🧦|soap 🧼|seal 🦭|soup 🍲|sad 😢|bus 🚌|house 🏠|mouse 🐭|salad 🥗|saw 🪚|goose 🪿",
    "a wet sock 🧦|my big bus 🚌|hot soup 🍲|a happy seal 🦭|a mouse in a hat 🐭|my new soap 🧼|a big hot sun ☀️",
    "I can ride a bus. 🚌|My sock got wet. 🧦|Mom made hot soup. 🍲|We all sat down. 🪑|I ate a big salad. 🥗|Can you see me? 👀|A mouse ran home. 🐭"),
  l: set({ text: "lll", emoji: "🎶", speak: "la" }, "la|lee|lie|low|loo",
    "lion 🦁|leaf 🍃|lemon 🍋|lock 🔒|light 💡|log 🪵|lips 👄|laptop 💻",
    "a big lion 🦁|a green leaf 🍃|my lemon 🍋|a hot light 💡|lock it up 🔒",
    "The lion can run. 🦁|I found a leaf. 🍃|Turn on the light. 💡|A lemon is sour. 🍋|Can you lock it? 🔒"),
  th: set({ text: "thhh", emoji: "💨", speak: null }, "thaw|thigh|thin|thud",
    "thumb 👍|three 3️⃣|thunder ⛈️|bath 🛁|tooth 🦷|mouth 👄|think 🤔|moth 🦋",
    "my thumb 👍|three cats 🐱|a warm bath 🛁|a loose tooth 🦷|open your mouth 👄",
    "I hurt my thumb. 👍|My tooth fell out. 🦷|I heard thunder. ⛈️|He has three cats. 🐱|I think so too. 🤔"),
  sh: set({ text: "shhh", emoji: "🤫", speak: "shh" }, "she|shy|show|shoe",
    "sheep 🐑|shoe 👟|ship 🚢|shell 🐚|shirt 👕|shark 🦈|fish 🐟|brush 🪥",
    "a big ship 🚢|my new shoe 👟|a red shirt 👕|a white sheep 🐑|a wet fish 🐟",
    "The sheep ate lunch. 🐑|I found a shell. 🐚|Put on your shoe. 👟|A shark can bite. 🦈|I want to feed the fish. 🐟"),
  ch: set({ text: "ch ch", emoji: "🚂", speak: "chuh" }, "chew|chow|chai|cha",
    "chair 🪑|cheese 🧀|chick 🐥|chin 😮|cherry 🍒|lunch 🥪|peach 🍑|beach 🏖️",
    "a red chair 🪑|more cheese 🧀|a tiny chick 🐥|a ripe peach 🍑|at the beach 🏖️",
    "Sit on the chair. 🪑|I like cheese. 🧀|We ran to the beach. 🏖️|The chick is yellow. 🐥|It is time for lunch. 🥪"),
  k: set({ text: "k k k", emoji: "📸", speak: "kuh" }, "key|cow|coo|kay",
    "cat 🐱|cup 🥤|key 🔑|cow 🐮|kite 🪁|cake 🎂|book 📖|duck 🦆",
    "a fat cat 🐱|my cup 🥤|a big cow 🐮|a new kite 🪁|read a book 📖",
    "The cat ran away. 🐱|I lost my key. 🔑|My kite is up high. 🪁|The duck is wet. 🦆|I ate the cake. 🎂"),
  g: set({ text: "g g g", emoji: "🐸", speak: "guh" }, "go|guy|goo|gow",
    "goat 🐐|gum 🍬|game 🎲|gate 🚪|gift 🎁|bug 🐛|egg 🥚|wagon 🛒",
    "a white goat 🐐|open the gate 🚪|a big gift 🎁|a tiny bug 🐛|my egg 🥚",
    "The goat ate my hat. 🐐|I want to play a game. 🎲|A bug is on me. 🐛|This gift is for you. 🎁|I ate an egg. 🥚"),
  f: set({ text: "fff", emoji: "🎈", speak: null }, "fee|fie|foe|fay",
    "fish 🐟|foot 🦶|fan 🪭|fox 🦊|fire 🔥|leaf 🍃|knife 🔪|phone 📱",
    "a red fox 🦊|my foot 🦶|a wet fish 🐟|a hot fire 🔥|a big leaf 🍃",
    "The fox ran away. 🦊|My foot is cold. 🦶|I can see a fish. 🐟|The phone is on. 📱|Turn on the fan. 🪭"),
  v: set({ text: "vvv", emoji: "🐝", speak: null }, "vee|vie|voe|vay",
    "van 🚐|vest 🦺|vet 🩺|violin 🎻|volcano 🌋|five 5️⃣|glove 🧤|stove 🍳",
    "a white van 🚐|my new vest 🦺|a hot stove 🍳|a lost glove 🧤|five cats 🐱",
    "The van is here. 🚐|The vet is kind. 🩺|I have a pet. 🐶|My glove is wet. 🧤|I am five today. 🎂"),
  z: set({ text: "zzz", emoji: "🐝", speak: null }, "zee|zoo|zay|zoe",
    "zoo 🦁|zebra 🦓|zipper 🤐|zero 0️⃣|zigzag 〰️|puzzle 🧩|pizza 🍕|lizard 🦎",
    "at the zoo 🦁|a baby zebra 🦓|my zipper 🤐|a green lizard 🦎|a hard puzzle 🧩",
    "We went to the zoo. 🦁|The zebra can run. 🦓|My zipper is stuck. 🤐|I did the puzzle. 🧩|A lizard ate the bug. 🦎"),
  j: set({ text: "j j j", emoji: "🤸", speak: "juh" }, "jay|joe|jaw|jee",
    "jump 🤸|juice 🧃|jam 🍓|jet ✈️|jacket 🧥|giraffe 🦒|bridge 🌉|badge 📛",
    "a warm jacket 🧥|more juice 🧃|a tall giraffe 🦒|a long bridge 🌉|jump up 🤸",
    "I can jump high. 🤸|I drank my juice. 🧃|The jet is loud. ✈️|Put on a jacket. 🧥|We ran over the bridge. 🌉"),
  p: set({ text: "p p p", emoji: "🍿", speak: "puh" }, "pay|pie|pow|poe",
    "pig 🐷|pie 🥧|pan 🍳|pen 🖊️|pizza 🍕|cup 🥤|soup 🍲|mop 🧹",
    "a pink pig 🐷|hot pie 🥧|my blue pen 🖊️|a big cup 🥤|a wet mop 🧹",
    "The pig is muddy. 🐷|I ate all my pie. 🥧|I lost my pen. 🖊️|The soup is hot. 🍲|Fill up my cup. 🥤"),
  b: set({ text: "b b b", emoji: "🥁", speak: "buh" }, "bay|bee|bye|boo",
    "ball ⚽|bear 🐻|bus 🚌|bed 🛏️|boat ⛵|book 📖|tub 🛁|web 🕸️",
    "a red ball ⚽|a brown bear 🐻|my soft bed 🛏️|a fast boat ⛵|a sticky web 🕸️",
    "Throw me the ball. ⚽|The bear is asleep. 🐻|My bed is warm. 🛏️|The boat is fast. ⛵|I am in the tub. 🛁"),
  t: set({ text: "t t t", emoji: "⏰", speak: "tuh" }, "tea|tie|toe|two",
    "toe 🦶|tiger 🐯|tent ⛺|table 🍽️|turtle 🐢|hat 🎩|boat ⛵|net 🥅",
    "my big toe 🦶|a slow turtle 🐢|in the tent ⛺|a red hat 🎩|a tall table 🍽️",
    "I hurt my toe. 🦶|The tiger is asleep. 🐯|We slept in a tent. ⛺|The turtle is slow. 🐢|My hat fell off. 🎩"),
  d: set({ text: "d d d", emoji: "🥁", speak: "duh" }, "day|die|doe|dee",
    "dog 🐶|duck 🦆|door 🚪|dish 🍽️|dinosaur 🦕|bed 🛏️|red 🔴|mud 🟤",
    "a wet dog 🐶|a yellow duck 🦆|open the door 🚪|a big dinosaur 🦕|in the mud 🟤",
    "My dog is asleep. 🐶|The duck can swim. 🦆|Please shut the door. 🚪|I like that dinosaur. 🦕|I sat on the bed. 🛏️"),
  m: set({ text: "mmm", emoji: "😋", speak: null }, "me|my|may|moo",
    "moon 🌙|mouse 🐭|milk 🥛|monkey 🐒|map 🗺️|gum 🍬|ham 🍖|home 🏠",
    "more milk 🥛|a tiny mouse 🐭|look at the moon 🌙|a silly monkey 🐒|my map 🗺️",
    "The moon is bright. 🌙|I want more milk. 🥛|A monkey can climb. 🐒|We are going home. 🏠|I lost the map. 🗺️"),
  n: set({ text: "nnn", emoji: "🎵", speak: null }, "no|knee|nigh|nay",
    "nose 👃|nest 🪺|nut 🥜|nine 9️⃣|night 🌃|sun ☀️|pan 🍳|moon 🌙",
    "my nose 👃|a bird nest 🪺|a dark night 🌃|the hot sun ☀️|not now ✋",
    "My nose is cold. 👃|The nest is up high. 🪺|It is night. 🌃|I am nine. 9️⃣|The sun is hot. ☀️"),
  ng: set({ text: "nnng", emoji: "🔔", speak: null }, "ing|ang|ong|ung",
    "ring 💍|king 🤴|wing 🪽|song 🎵|swing 🎠|long 📏|pink 🩷|bank 🏦",
    "a gold ring 💍|a happy king 🤴|a long song 🎵|on the swing 🎠|a pink hat 🎩",
    "The king is here. 🤴|I like that song. 🎵|Push me on the swing. 🎠|I found a ring. 💍|The bird hurt a wing. 🪽"),
  h: set({ text: "hhh", emoji: "🪟", speak: null }, "he|hi|hay|hoe",
    "hat 🎩|house 🏠|horse 🐴|hand ✋|heart ❤️|hippo 🦛|hug 🤗|honey 🍯",
    "a big hat 🎩|my hand ✋|a fast horse 🐴|a red house 🏠|a warm hug 🤗",
    "My hat fell off. 🎩|The horse can run. 🐴|Hold my hand. ✋|I live in a house. 🏠|Can I get a hug? 🤗"),
  w: set({ text: "wuh", emoji: "🌊", speak: "wuh" }, "we|way|woe|woo",
    "water 💧|web 🕸️|worm 🪱|window 🪟|wagon 🛒|wolf 🐺|wave 👋|watch ⌚",
    "cold water 💧|a tiny worm 🪱|open the window 🪟|a big wave 🌊|my watch ⌚",
    "I want some water. 💧|The worm is long. 🪱|A wolf can howl. 🐺|Pull the wagon. 🛒|Look out the window. 🪟"),
  y: set({ text: "yuh", emoji: "🪀", speak: "yuh" }, "ye|yay|you|yo",
    "yes ✅|yellow 🟡|yo-yo 🪀|yarn 🧶|yawn 🥱|yak 🐂|yogurt 🥣|yard 🏡",
    "a yellow hat 🎩|soft yarn 🧶|a big yawn 🥱|in the yard 🏡|cold yogurt 🥣",
    "Yes, I can. ✅|The yarn is soft. 🧶|I like yogurt. 🥣|We ran in the yard. 🏡|I have a yellow hat. 🎩"),
  dh: set({ text: "thhh", emoji: "🐝", speak: null }, "thee|thy|though|they",
    "this 👇|that 👉|them 👥|there 📍|mother 👩|father 👨|brother 👦|feather 🪶",
    "this one 👇|that dog 🐶|my mother 👩|over there 📍|a soft feather 🪶",
    "This is mine. 👇|That is a cat. 🐱|My brother is tall. 👦|They went home. 🏠|I found a feather. 🪶"),
  zh: set({ text: "zhhh", emoji: "🧞", speak: null }, "zha|zhee|zhoo|zhay",
    "treasure 💎|measure 📏|television 📺|garage 🚗|beige 🟤",
    "find the treasure 💎|measure it 📏|in the garage 🚗|a loud television 📺",
    "We found the treasure. 💎|Can you measure me? 📏|The bike is in the garage. 🚲|Turn off the television. 📺"),
  blends: set([{ text: "sss-poon", emoji: "🥄", speak: "spoon" }, { text: "sss-top", emoji: "🛑", speak: "stop" }, { text: "b-lue", emoji: "🔵", speak: "blue" }], "spy|sky|blow|play|tray",
    "spoon 🥄|stop 🛑|snake 🐍|star ⭐|blue 🔵|plane ✈️|tree 🌳|frog 🐸|clock 🕐|sleep 😴",
    "a big spoon 🥄|a blue plane ✈️|a tall tree 🌳|a green frog 🐸|stop here 🛑",
    "The snake is long. 🐍|I saw a star. ⭐|The frog can hop. 🐸|Go to sleep. 😴|Look at the plane. ✈️"),
  ends: set([{ text: "u-p", emoji: "⬆️", speak: "up" }, { text: "ea-t", emoji: "🍽️", speak: "eat" }, { text: "e-gg", emoji: "🥚", speak: "egg" }], "up|eat|ape|egg|off",
    "dog 🐶|cup 🥤|bed 🛏️|hat 🎩|bus 🚌|book 📖|leaf 🍃|web 🕸️",
    "a wet dog 🐶|my red cup 🥤|a soft bed 🛏️|on the bus 🚌|a good book 📖",
    "I see a dog. 🐶|I want my cup. 🥤|Let me read a book. 📖|He has a hat. 🎩|We are on the bus. 🚌"),
  long: set([{ text: "ba-na-na", emoji: "🍌", speak: "banana" }, { text: "el-e-phant", emoji: "🐘", speak: "elephant" }, { text: "di-no-saur", emoji: "🦕", speak: "dinosaur" }], "ba…nana 🍌|ele…phant 🐘|dino…saur 🦕|com…puter 💻",
    "banana 🍌|elephant 🐘|dinosaur 🦕|butterfly 🦋|tomato 🍅|computer 💻|umbrella ☂️|spaghetti 🍝",
    "a ripe banana 🍌|a baby elephant 🐘|my umbrella ☂️|a big dinosaur 🦕|hot spaghetti 🍝",
    "I ate a banana. 🍌|The elephant is big. 🐘|A butterfly is on me. 🦋|I like spaghetti. 🍝|Where is my umbrella? ☂️"),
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
  sh: { how: "Push your lips out a little, pull your tongue back, and blow soft, wide air.", notThis: "If your tongue slides forward, you will hear S." },
  ch: { how: "Start with your tongue behind your top teeth, like T, then let out a quick SH.", notThis: "If there is no stop at the start, you will hear SH." },
  k: { how: "Keep the tip of your tongue down. Lift the back of it, then pop.", notThis: "If the tip goes up, you will hear T." },
  g: { how: "Keep the tip of your tongue down. Lift the back and pop, with your voice on.", notThis: "If the tip goes up, you will hear D." },
  f: { how: "Rest your top teeth on your bottom lip and blow.", notThis: "If your lips close, you will hear P." },
  v: { how: "Rest your top teeth on your bottom lip and buzz.", notThis: "If your lips close, you will hear B." },
  z: { how: "Make an S, then turn your voice on so it buzzes.", notThis: "If the buzz stops, you will hear S." },
  j: { how: "Make a CH with your voice on.", notThis: "If your tongue only taps, you will hear D." },
  p: { how: "Press your lips together, then pop them open with a puff of air.", notThis: "If your voice starts too soon, you will hear B." },
  b: { how: "Press your lips together, then pop them open with your voice on.", notThis: "If your voice stays off, you will hear P." },
  t: { how: "Tap the tip of your tongue behind your top teeth with a puff of air.", notThis: "If the back of your tongue does the work, you will hear K." },
  d: { how: "Tap the tip of your tongue behind your top teeth with your voice on.", notThis: "If the back of your tongue does the work, you will hear G." },
  m: { how: "Close your lips and hum. Feel it buzz in your nose.", notThis: "If the hum stops, you will hear B." },
  n: { how: "Put the tip of your tongue behind your top teeth and hum through your nose.", notThis: "If the hum stops, you will hear D." },
  ng: { how: "Lift the back of your tongue and hum, like the end of “ring”.", notThis: "If the tip goes up, you will hear N." },
  h: { how: "Open your mouth and let out warm air, like fogging up a window.", notThis: "With no air, the sound goes missing." },
  w: { how: "Make your lips round, like a kiss, then open them.", notThis: "If your teeth touch your lip, you will hear V." },
  y: { how: "Smile and lift the middle of your tongue up high, then slide off.", notThis: "If the tip of your tongue lifts, you will hear L." },
  dh: { how: "Peek the tip of your tongue between your teeth and buzz.", notThis: "If your tongue taps behind your teeth, you will hear D." },
  zh: { how: "Make a SH, then turn your voice on so it buzzes.", notThis: "If the buzz stops, you will hear SH." },
  blends: { how: "Say both sounds, one right after the other. Stretch the first one.", notThis: "If one hides, “spoon” turns into “poon”." },
  ends: { how: "Hold on to the word until its very last sound.", notThis: "If the end drops off, “dog” turns into “daw”." },
  long: { how: "Clap once for every beat, then say it smoothly.", notThis: "If a beat goes missing, “banana” turns into “nana”." },
};

/**
 * True if an item is safe to practice with. R and S are scored by the engine, so they need exactly one place it
 * could hear the target: a phrase with two R sounds could pass on the easier one, and "fish" could be mistaken for
 * a bad S. A person judges everything else, so there the target only has to be present.
 * Used on our own lists in tests and on every AI-written item before a child sees it.
 */
export function hasOneTarget(sound: Sound, text: string): boolean {
  const t = text.toLowerCase().replace(/[^a-z' ]/g, "");
  const count = (re: RegExp) => (t.match(re) ?? []).length;
  const VOICED = /\b(the|this|that|they|them|then|there|these|those|than|thee|thy|though|mother|father|brother|feather|weather|with)\b/g;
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
      return count(/th/g) > count(VOICED);
    case "dh":
      return count(VOICED) > 0;
    case "long":
      return t.split(" ").some((word) => (word.match(/[aeiouy]+/g) ?? []).length >= 3);
    default:
      return INFO[sound].spelled!.test(t);
  }
}
