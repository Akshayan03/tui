/**
 * Speech difficulties that are not about one sound. A parent ticks what they notice, never a diagnosis.
 * Each one says who should see the child, and which activities are safe to offer at home.
 */
export const NEED_IDS = ["stutter", "clutter", "apraxia", "weak", "voice", "nasal", "quiet", "words"] as const;
export type Need = (typeof NEED_IDS)[number];
export type Activity = "ladder" | "read" | "scripts" | "pause" | "together" | "care" | "describe";

export interface NeedInfo {
  /** Short name for plans and lists. */
  name: string;
  /** What a parent notices, for the setup list. */
  sign: string;
  /** What a professional might call it. */
  called: string;
  /** Who to see, and why, when no therapist is involved. */
  see: string;
  /** Shown even when a therapist is involved, because a doctor has to look first. */
  always?: boolean;
  /** What Tui does about it, said plainly, including when that is not much. */
  tui: string;
  home: { do: string; skip: string };
  activities: Activity[];
  /** Kept shut until a therapist is involved: the wrong practice can set the wrong movements. */
  needsTherapist?: boolean;
  /** Needs more time to start or finish a sentence. */
  slow?: boolean;
}

export const NEEDS: Record<Need, NeedInfo> = {
  stutter: {
    name: "Stuttering", sign: "They repeat, stretch or get stuck on words", called: "stuttering",
    see: "Stuttering is best supported by a therapist who knows it well. Tui does not treat it.",
    tui: "A ladder of small brave steps, reading together, and words for telling people. Tui never counts or scores a stutter.",
    home: { do: "Keep eye contact, wait, and answer what they said. Let them finish every word.", skip: "“Slow down”, “take a breath”, “start over”. It sounds kind, but it tells a child their talking is a problem, and it does not help." },
    activities: ["ladder", "read", "scripts"], slow: true,
  },
  clutter: {
    name: "Fast or jumbled talking", sign: "They talk so fast or jumbled that words run together", called: "cluttering",
    see: "Fast, jumbled talking can look like stuttering but needs different help, so ask a speech-language pathologist which it is.",
    tui: "Practice at stopping between ideas, one piece of a sentence at a time.",
    home: { do: "Pause between your own sentences, and ask about the part you missed.", skip: "“Slow down” over and over. Show the pause instead." },
    activities: ["pause", "scripts"],
  },
  apraxia: {
    name: "Planning the movements for words", sign: "The same word comes out differently each time, or long words fall apart", called: "childhood apraxia of speech",
    see: "This can be apraxia of speech. It needs a speech-language pathologist trained in it, and children don't usually outgrow it without help.",
    tui: "Watch, say it together, then say it alone, with words your therapist picks. This opens once a therapist is involved.",
    home: { do: "Sit face to face so they can watch your mouth. Practice a few useful words often.", skip: "Tongue or blowing exercises without speech. The research hasn't shown that they help." },
    activities: ["together", "scripts"], needsTherapist: true, slow: true,
  },
  weak: {
    name: "Slurred or very soft speech", sign: "Their speech is slurred, mumbled or very soft", called: "dysarthria",
    see: "Slurred or very soft speech can come from weak muscles. See a doctor and a speech-language pathologist. If it started suddenly, get medical help now.",
    tui: "Short, clear phrases with room to breathe. This opens once a therapist is involved.",
    home: { do: "Turn off background noise and get close. Ask for the one word you missed.", skip: "Long practice when they are tired." },
    activities: ["pause", "together", "scripts"], needsTherapist: true, slow: true,
  },
  voice: {
    name: "Hoarse or rough voice", sign: "Their voice is hoarse, rough or breathy, and it isn't just a cold", called: "a voice disorder",
    see: "A hoarse voice that lasts 4 weeks needs a doctor to look at the voice box before any voice practice. Trouble breathing needs help now.", always: true,
    tui: "Everyday ways to look after a voice. Tui has no voice exercises, on purpose.",
    home: { do: "Offer water often, and walk over to talk instead of calling across the house.", skip: "Shouting over noise, and lots of throat clearing." },
    activities: ["care"],
  },
  nasal: {
    name: "Speech through the nose", sign: "They sound like they talk through their nose, or always sound blocked", called: "a resonance disorder",
    see: "Speech through the nose often has a physical cause that practice can't fix. Ask your doctor for a speech-language pathologist, or a cleft and craniofacial team.", always: true,
    tui: "Only the sounds a therapist picks. Tui can't hear or change nasal speech.",
    home: { do: "Keep the appointments, and answer what they say.", skip: "Blowing exercises. We found no good evidence for them." },
    activities: [],
  },
  quiet: {
    name: "Speaking feels too scary", sign: "They talk at home, but not at school or with other people", called: "selective mutism",
    see: "Talking at home but not elsewhere for more than a month can be an anxiety called selective mutism. Start with your child's doctor.",
    tui: "A ladder that starts without any talking. Talk Time can be played by tapping.",
    home: { do: "Take small steps, and let a nod or a whisper count.", skip: "Pushing them to speak, or a big fuss when they do." },
    activities: ["ladder", "scripts"], slow: true,
  },
  words: {
    name: "Finding words and making sentences", sign: "They have trouble finding words or putting sentences together", called: "a language disorder",
    see: "Trouble with words and sentences is a language difficulty, not a speech sound one. A speech-language pathologist can test it.",
    tui: "Describing games that help a word come, and storytelling in Talk Time.",
    home: { do: "Talk and read every day, and say their short sentence back a little longer. Two languages at home won't cause a delay.", skip: "Quizzing: “what's this called?”" },
    activities: ["describe", "scripts"], slow: true,
  },
};

/** Activities a child may open now. */
export function activitiesFor(needs: Need[], hasTherapist: boolean): Activity[] {
  const open = needs.filter((n) => hasTherapist || !NEEDS[n].needsTherapist);
  return [...new Set(open.flatMap((n) => NEEDS[n].activities))];
}

export const needsTime = (needs: Need[]): boolean => needs.some((n) => NEEDS[n].slow);

const FIRST = ["Wave to someone new", "Point to what I want at a shop", "Whisper to someone at home while a friend is near"];
const STEPS = ["Tell a pet or a toy about my day", "Ask someone at home a question", "Tell a joke at dinner", "Say hi to a neighbor", "Order my own food", "Answer a question in class"];

/** Small steps, easiest first. A child who can't yet speak to others starts with steps that need no voice. */
export const ladderFor = (needs: Need[]) =>
  [...(needs.includes("quiet") ? FIRST : []), ...STEPS, ...(needs.includes("stutter") ? ["Tell a friend that I stutter"] : [])].map((text, i) => ({ id: `l${i + 1}`, text }));

const LINES: Partial<Record<Need, string[]>> = {
  stutter: ["I stutter. Give me a second and I'll get there.", "Please don't finish my words. I like to say them.", "It's called stuttering. It's just how I talk.", "I'm not nervous. I'm just stuck on a word."],
  clutter: ["Let me say that again.", "Did you get all of that?"],
  apraxia: ["My mouth needs a second to find the word.", "Can I show you instead?"],
  weak: ["Can you come closer? My voice is soft.", "Which word did you miss?"],
  quiet: ["Can I point to it?", "I'd like to say it later."],
  words: ["I know it, but I can't find the word.", "Can you give me a clue?"],
};
export const linesFor = (needs: Need[]): string[] => [...needs.flatMap((n) => LINES[n] ?? []), "Can you ask me again?"];
