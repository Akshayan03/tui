import type { TalkReply, TalkRequest } from "./api";

export interface Scenario {
  id: string;
  title: string;
  emoji: string;
  /** The everyday skill being rehearsed. */
  skill: string;
  /** Who Humkite plays, for the AI. */
  role: string;
  /** The same, for the child: "I will play ...". */
  pretend: string;
  /** Written conversation used when AI conversations are off. */
  script: string[];
  /** Tap-to-answer choices for a child who would rather not speak yet, one row per line. */
  choices: string[][];
}

export const SCENARIOS: Scenario[] = [
  {
    id: "ice-cream", title: "Order ice cream", emoji: "🍦", skill: "Asking for what you want",
    role: "a friendly person working at an ice cream shop", pretend: "someone selling ice cream",
    script: ["Hi there! What can I get you?", "Good pick. Cup or cone?", "Do you want anything on top?", "Coming up! Do you want a spoon or a napkin?", "Here you go. Have a great day!"],
    choices: [["Chocolate, please", "What do you have?"], ["A cone", "A cup"], ["Rainbow sprinkles", "No, thank you"], ["A spoon, please", "Both, please"], ["Thank you!", "Bye!"]],
  },
  {
    id: "join-game", title: "Join a game", emoji: "⚽", skill: "Starting with other kids",
    role: "a kid at recess who is playing a ball game with friends", pretend: "a kid at recess",
    script: ["Hey! We are playing ball tag. What's up?", "Sure! Have you played before?", "OK, you can be on my team. Do you want to throw or run?", "Nice. What should our team name be?", "Ha, I love it. Let's go!"],
    choices: [["Can I play too?", "How do you play?"], ["Yes, a lot", "No, can you show me?"], ["I want to run", "I want to throw"], ["The Rockets", "You pick"], ["Let's go!", "This is fun"]],
  },
  {
    id: "ask-teacher", title: "Ask for help", emoji: "🙋", skill: "Saying when you need something",
    role: "a kind teacher in a classroom", pretend: "a teacher",
    script: ["Hi. Did you need something?", "Thanks for telling me. Which part is tricky?", "That part trips up a lot of people. Shall we do one together, or do you want a hint?", "Good thinking. How does it feel now?", "I am glad you asked. Good luck with the rest!"],
    choices: [["I need help", "I don't get this"], ["All of it", "Just the last one"], ["Do one with me", "A hint, please"], ["Better", "Still hard"], ["Thank you", "OK!"]],
  },
  {
    id: "tell-story", title: "Tell about your day", emoji: "🌤️", skill: "Telling a story in order",
    role: "a neighbor stopping to ask about the child's day", pretend: "a neighbor",
    script: ["Hello! What did you do today?", "Oh, fun! What happened first?", "And then what?", "What was the best part?", "That was a good story. Bye for now!"],
    choices: [["I played outside", "I went to school"], ["We ate lunch", "I saw my friend"], ["Then we went home", "Something funny!"], ["The end", "All of it"], ["Bye!", "See you"]],
  },
  {
    id: "disagree", title: "Say no kindly", emoji: "🤝", skill: "Disagreeing and staying friends",
    role: "a kid who wants to play a game the child may not want to play", pretend: "a kid who wants to play",
    script: ["Let's play hide and seek again!", "Aw. What do you want to do instead?", "Hmm, maybe. Why is that one good?", "OK. Can we do yours first and then mine?", "Deal. That was a kind way to say it."],
    choices: [["Not right now", "I don't want to"], ["Let's draw", "Let's build something"], ["It is more fun", "We can both do it"], ["Yes, deal", "Mine twice, then yours"], ["You too", "Let's go"]],
  },
];

/** Used when the AI is off or fails. Also a floor under the AI: it runs on every child message. */
const CONCERN = /\b(hurt(s|ing)? me|hits? me|hitting me|touch(es|ed|ing)? me|kill|want to die|hurt myself|scared (of|to go) (home|him|her)|not safe|run away|(hurt|hurting|cut|cutting|starve|starving) myself|suicid\w*|(want|wish) (to be|i was|i were) dead|(not|don'?t) want to (live|be alive)|end my life|make myself (sick|throw up))\b/i;

export const concernIn = (text: string): string | null => (CONCERN.test(text) ? text.slice(0, 200) : null);

export const SAFE_REPLY =
  "Thank you for telling me. That sounds important. I am only an app, so please tell a grown-up you trust, like a teacher or nurse. If you are in danger right now, call 911. If you feel like hurting yourself, call or text 988. You did the right thing by saying it.";

/**
 * A last check on what the AI wrote before a child hears it. It must not pass for a person, ask who the child is,
 * keep secrets, flatter, invite the child back, or make them feel needed. On a match the written script is used instead.
 */
const UNFIT = new RegExp([
  "\\bi('m| am) (a )?(real|human|person|not a (computer|robot|machine|program))\\b",
  "what('s| is) your (full |last |first |real )?(name|address|phone|number|school)\\b", "where do you live", "(which|what) school",
  "\\bsecret\\b", "(don't|do not|never) tell (anyone|your|mom|dad|a grown)",
  "\\bi('ll| will)? (love|miss|need) you\\b", "\\bi('m| am|'ll be| will be) (so )?(lonely|sad)\\b", "(don't|do not|please don't) (go|leave)\\b",
  "best friend", "proud of you", "\\byou('re| are) (so |really |just )?(amazing|smart|special|perfect|the best|my favou?rite)\\b",
  "\\bcome back (soon|tomorrow|later|again|any ?time|and (see|talk|play))\\b", "https?:|www\\.",
].join("|"), "i");

export const unfit = (reply: string): boolean => UNFIT.test(reply.replaceAll("\u2019", "'"));

/** Said and shown before every scene. */
export const introFor = (s: Scenario): string => `Let's pretend! I am Humkite, a computer, not a person. I will play ${s.pretend}.`;

export function scriptedReply(req: TalkRequest): TalkReply {
  const scenario = SCENARIOS.find((s) => s.id === req.scenario) ?? SCENARIOS[0];
  const last = req.turns.filter((t) => t.who === "child").at(-1);
  const concern = last ? concernIn(last.text) : null;
  if (concern) return { reply: SAFE_REPLY, concern, done: true, source: "built-in" };
  const n = Math.min(req.turns.filter((t) => t.who === "humkite").length, scenario.script.length - 1);
  return { reply: scenario.script[n], concern: null, done: n === scenario.script.length - 1, source: "built-in" };
}
