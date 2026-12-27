import type { AppState } from "./types";

/**
 * Tui's tree. A finished activity opens one flower, whatever the score was. Nothing ever falls off: a reward a child
 * can lose punishes a sick day, and Canada's Children's Privacy Code (2026) names streaks as a way to exploit children.
 * There is a daily limit too, so the tree never asks for more practice than is good for a child.
 */
export const PER_VISITOR = 3;
export const DAILY_FLOWERS = 6;

export interface Visitor { emoji: string; name: string; fact: string }
export type Bloom = "kowhai" | "pohutukawa" | "jacaranda" | "cherry";

/**
 * One tree after another, so there is always someone new to meet. The first one alone ran out in under three weeks. When
 * the last is full the first kind grows again, and old friends come back.
 */
export const TREES: { bloom: Bloom; name: string; visitors: Visitor[] }[] = [
  { bloom: "kowhai", name: "Yellow tree", visitors: [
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
  ] },
  { bloom: "pohutukawa", name: "Red tree by the sea", visitors: [
    { emoji: "🦀", name: "Crab", fact: "Most crabs walk sideways." },
    { emoji: "🐧", name: "Penguin", fact: "Penguins can't fly, but they zoom through water." },
    { emoji: "🐠", name: "Fish", fact: "Most fish sleep with their eyes open." },
    { emoji: "🐙", name: "Octopus", fact: "An octopus has three hearts." },
    { emoji: "🐬", name: "Dolphin", fact: "Dolphins sleep with one eye open." },
    { emoji: "🦩", name: "Flamingo", fact: "Flamingos turn pink from the food they eat." },
    { emoji: "🐚", name: "Hermit crab", fact: "Hermit crabs move into empty shells." },
    { emoji: "🦦", name: "Otter", fact: "Sea otters sometimes hold paws while they sleep." },
    { emoji: "🐡", name: "Pufferfish", fact: "A pufferfish gulps water to puff up like a ball." },
    { emoji: "🦞", name: "Lobster", fact: "A lobster can grow back a lost claw." },
    { emoji: "🦢", name: "Swan", fact: "A baby swan is called a cygnet." },
    { emoji: "🦭", name: "Seal", fact: "Some seals can hold their breath for an hour." },
    { emoji: "🦑", name: "Squid", fact: "A giant squid's eyes are as big as dinner plates." },
    { emoji: "🦈", name: "Shark", fact: "Sharks keep growing new teeth all their lives." },
    { emoji: "🐳", name: "Whale", fact: "The blue whale is the biggest animal in the world." },
    { emoji: "🧜", name: "Mermaid", fact: "Mermaids are only in stories. So how did this one get here?" },
  ] },
  { bloom: "jacaranda", name: "Purple tree", visitors: [
    { emoji: "🐒", name: "Monkey", fact: "Monkeys clean each other's fur to be good friends." },
    { emoji: "🦓", name: "Zebra", fact: "No two zebras have the same stripes." },
    { emoji: "🦒", name: "Giraffe", fact: "A giraffe has a long, dark purple tongue." },
    { emoji: "🐨", name: "Koala", fact: "Koalas sleep for most of the day." },
    { emoji: "🦘", name: "Kangaroo", fact: "A baby kangaroo is called a joey." },
    { emoji: "🐍", name: "Snake", fact: "Snakes smell with their tongues." },
    { emoji: "🐘", name: "Elephant", fact: "Elephants can feel far-away rumbles with their feet." },
    { emoji: "🦥", name: "Sloth", fact: "Sloths climb down to poop only about once a week." },
    { emoji: "🐪", name: "Camel", fact: "A camel's hump is full of fat, not water." },
    { emoji: "🦚", name: "Peacock", fact: "Peacocks shake their tail feathers to show off." },
    { emoji: "🦏", name: "Rhino", fact: "A rhino's horn is made of the same stuff as your nails." },
    { emoji: "🐆", name: "Leopard", fact: "Leopards like to nap in trees." },
    { emoji: "🐊", name: "Crocodile", fact: "Crocodile moms carry their babies in their mouths." },
    { emoji: "🦛", name: "Hippo", fact: "A hippo's skin makes its own sunscreen." },
    { emoji: "🦍", name: "Gorilla", fact: "Gorillas make a new bed every night." },
    { emoji: "🦁", name: "Lion", fact: "You can hear a lion roar from miles away." },
  ] },
  { bloom: "cherry", name: "Pink tree", visitors: [
    { emoji: "🐰", name: "Rabbit", fact: "Happy rabbits jump and twist. It's called a binky." },
    { emoji: "🦊", name: "Fox", fact: "A fox wraps up in its own tail to stay warm." },
    { emoji: "🐹", name: "Hamster", fact: "Hamsters carry snacks in their cheeks." },
    { emoji: "🦌", name: "Deer", fact: "Baby deer have spots that help them hide." },
    { emoji: "🐭", name: "Mouse", fact: "Mice sing songs too high for us to hear." },
    { emoji: "🐼", name: "Panda", fact: "Pandas munch bamboo for most of the day." },
    { emoji: "🦝", name: "Raccoon", fact: "Raccoons find food in the dark by feeling for it." },
    { emoji: "🦫", name: "Beaver", fact: "Beavers cut down trees with their teeth." },
    { emoji: "🦨", name: "Skunk", fact: "Many skunks stamp their feet before they spray." },
    { emoji: "🐺", name: "Wolf", fact: "Wolves howl to find their family." },
    { emoji: "🐻", name: "Bear", fact: "Many bears sleep through the winter." },
    { emoji: "🦕", name: "Long-neck", fact: "The longest dinosaurs were longer than two buses." },
    { emoji: "🦖", name: "T. rex", fact: "Some T. rex teeth were as long as a banana." },
    { emoji: "🦄", name: "Unicorn", fact: "The unicorn is the national animal of Scotland." },
    { emoji: "🐉", name: "Dragon", fact: "There is a real lizard called the Komodo dragon." },
    { emoji: "🌠", name: "Shooting star", fact: "A shooting star is a tiny bit of space rock, glowing hot." },
  ] },
];

/** Everyone, in the order they come. */
export const VISITORS: Visitor[] = TREES.flatMap((t) => t.visitors);
export const PER_TREE = TREES[0].visitors.length * PER_VISITOR;

/** The visitors met so far, each once. */
export const visitorsFor = (flowers: number) => VISITORS.slice(0, Math.floor(flowers / PER_VISITOR));

/** The tree growing now. A full one stays until the next flower, so the last one is still seen opening. */
export function treeAt(flowers: number): { n: number; tree: (typeof TREES)[number]; flowers: number; guests: Visitor[] } {
  const n = Math.max(0, Math.ceil(flowers / PER_TREE) - 1);
  const tree = TREES[n % TREES.length];
  const own = flowers - n * PER_TREE;
  return { n, tree, flowers: own, guests: tree.visitors.slice(0, Math.floor(own / PER_VISITOR)) };
}

const day = (t: number) => new Date(t).toDateString();

/** Adds a flower unless today's limit is reached. */
export function bloom(s: Pick<AppState, "tree">, now: number): Pick<AppState, "tree"> {
  const today = s.tree.day === day(now) ? s.tree.today : 0;
  if (today >= DAILY_FLOWERS) return { tree: s.tree };
  return { tree: { flowers: s.tree.flowers + 1, day: day(now), today: today + 1 } };
}

/** The visitor this flower brought, if it brought one. */
export const newVisitor = (before: number, after: number) =>
  after > before && after % PER_VISITOR === 0 ? VISITORS[(after / PER_VISITOR - 1) % VISITORS.length] : null;
/** They have been before, on the first round of trees. */
export const isBack = (flowers: number) => flowers > VISITORS.length * PER_VISITOR;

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
