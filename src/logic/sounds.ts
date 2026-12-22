/** Everything a child can practice: all 24 English consonants, and three things that happen to whole words. */
export const SOUNDS = [
  "r", "s", "l", "th", "sh", "ch", "k", "g", "f", "v", "z", "j",
  "p", "b", "t", "d", "m", "n", "ng", "h", "w", "y", "dh", "zh",
  "blends", "ends", "long",
] as const;
export type Sound = (typeof SOUNDS)[number];

interface Info {
  label: string;
  /** What a parent might hear, in the setup list. */
  example: string;
  /** Letters that spell it, to underline on screen and to check written items. */
  spelled: RegExp | null;
  /** How to describe it to the AI word writer, where the label is not enough. */
  about?: string;
}

export const INFO: Record<Sound, Info> = {
  r: { label: "R", example: "“wabbit” for rabbit", spelled: /r+/ },
  s: { label: "S", example: "“thun” for sun, or a slushy S", spelled: /s+/ },
  l: { label: "L", example: "“wion” for lion", spelled: /l+/ },
  th: { label: "TH", example: "“fumb” for thumb", spelled: /th/ },
  sh: { label: "SH", example: "“sue” for shoe", spelled: /sh/ },
  ch: { label: "CH", example: "“share” for chair", spelled: /tch|ch/ },
  k: { label: "K", example: "“tat” for cat", spelled: /ck|k|c(?![ehiy])/ },
  g: { label: "G", example: "“doe” for go", spelled: /g+/ },
  f: { label: "F", example: "“pan” for fan", spelled: /f+|ph/ },
  v: { label: "V", example: "“ban” for van", spelled: /v/ },
  z: { label: "Z", example: "“sue” for zoo", spelled: /z+/ },
  j: { label: "J", example: "“dump” for jump", spelled: /j|dge|g(?=[ei])/ },
  p: { label: "P", example: "“big” for pig", spelled: /p+(?!h)/ },
  b: { label: "B", example: "“pall” for ball", spelled: /b+/ },
  t: { label: "T", example: "“cub” for tub", spelled: /t+(?!h)/ },
  d: { label: "D", example: "“gog” for dog", spelled: /d+/ },
  m: { label: "M", example: "“bob” for mom", spelled: /m+/ },
  n: { label: "N", example: "“doze” for nose", spelled: /n+/ },
  ng: { label: "NG", example: "“rin” for ring", spelled: /ng|n(?=k)/, about: "NG sound at the end of a syllable (ring, long)" },
  h: { label: "H", example: "“at” for hat", spelled: /h/ },
  w: { label: "W", example: "“vet” for wet", spelled: /w/ },
  y: { label: "Y", example: "“less” for yes", spelled: /y/ },
  dh: { label: "TH in “this”", example: "“dis” for this", spelled: /th/, about: "voiced TH sound (this, that, mother)" },
  zh: { label: "ZH", example: "“trezza” for treasure", spelled: /s(?=ure|ion|ual)|ge|zh/, about: "ZH sound (treasure, television, beige)" },
  blends: { label: "Blends", example: "“poon” for spoon", spelled: /s[ptkmnlwc]r?|[bcfgps]l|[bcdfgpt]r|tw/, about: "two consonants together at the start of a word (spoon, blue, train)" },
  ends: { label: "Word endings", example: "“daw” for dog", spelled: /[bdfgklmnpstvz]+e?(?=[.!?]?$)/, about: "clear last consonant of a short word (dog, cup)" },
  long: { label: "Long words", example: "“nana” for banana", spelled: null, about: "every syllable of a word with three or more syllables (banana, dinosaur)" },
};

export const SOUND_LABEL = Object.fromEntries(SOUNDS.map((s) => [s, INFO[s].label])) as Record<Sound, string>;

/** What a listener is asked about. "A clear Blends" would mean nothing. */
const WHOLE: Partial<Record<Sound, string>> = { blends: "both sounds", ends: "the last sound", long: "every beat", dh: "a clear TH" };
export const heardAs = (s: Sound): string => WHOLE[s] ?? `a clear ${SOUND_LABEL[s]}`;

export const SOUND_GROUPS: { title: string; sounds: Sound[] }[] = [
  { title: "Most often tricky", sounds: ["r", "s", "l", "th", "sh", "ch", "k", "g", "f"] },
  { title: "Whole words", sounds: ["blends", "ends", "long"] },
  { title: "Every other sound", sounds: ["v", "z", "j", "p", "b", "t", "d", "m", "n", "ng", "h", "w", "y", "dh", "zh"] },
];

/** The same names inside a sentence: "K and long words". */
const isWord = (s: Sound) => s === "blends" || s === "ends" || s === "long";
export const inWords = (s: Sound): string => (isWord(s) ? SOUND_LABEL[s].toLowerCase() : SOUND_LABEL[s]);

/** "one K word", "one long word": something a family can pick at home. */
export const wordFor = (s: Sound): string =>
  ({ blends: "word that starts with two sounds, like “spoon”,", ends: "short word, like “dog”,", long: "long word", dh: "word like “this”", zh: "word like “treasure”" } as Partial<Record<Sound, string>>)[s] ?? `${SOUND_LABEL[s]} word`;

/** Whole-word targets have no sound to say alone. They start in slow motion. */
export const firstStep = (s: Sound): string => (isWord(s) ? "Slow-motion" : "Sound");

export const cap = (text: string) => text[0].toUpperCase() + text.slice(1);
