import type { Sound } from "./sounds";

/**
 * Words about what a child loves, with no AI needed. Every one is checked by the same rule as the built-in lists
 * (tests/share.test.ts), so R and S words hold exactly one place the scoring could listen to.
 */
export const THEMES = ["Animals", "Food", "Space", "Sports", "Vehicles", "Home"] as const;
export type Theme = (typeof THEMES)[number];

const w = (text: string) => text.split(" ");
const BANK: Record<Theme, Partial<Record<Sound, string[]>>> = {
  Animals: { r: w("rabbit raccoon rat robin"), s: w("seal mouse goose salamander"), l: w("lion lamb lizard leopard"), k: w("cat cow kitten camel duck"), g: w("goat goose gorilla dog pig"), f: w("fish fox frog wolf"), sh: w("sheep shark fish"), ch: w("chick cheetah chimp"), th: w("moth panther sloth"), v: w("vulture beaver raven"), blends: w("frog snake snail crab swan"), ends: w("dog cat pig bat"), long: w("elephant kangaroo butterfly crocodile") },
  Food: { r: w("rice radish ravioli raisin"), s: w("soup salad salt"), l: w("lemon lime melon lettuce"), k: w("cake cookie corn kiwi"), g: w("egg gum yogurt burger"), f: w("fig fudge muffin waffle"), sh: w("mushroom fish radish"), ch: w("cheese cherry peach sandwich"), th: w("broth"), v: w("vanilla gravy olive"), blends: w("bread plum grape spaghetti"), ends: w("nut egg jam bun"), long: w("banana tomato broccoli spaghetti") },
  Space: { r: w("rocket robot ray"), s: w("sun Saturn"), l: w("light launch alien"), k: w("comet rocket cape dark"), g: w("galaxy gravity"), f: w("far flight float"), sh: w("ship shine shadow"), ch: w("launch watch chart"), th: w("Earth"), v: w("Venus rover"), blends: w("star space planet spin"), ends: w("moon light red night"), long: w("astronaut telescope satellite") },
  Sports: { r: w("run race ride"), s: w("sail sit seat"), l: w("goal ball lap"), k: w("kick catch hockey"), g: w("goal goggles"), f: w("field surf golf"), sh: w("shoot finish shirt"), ch: w("catch coach match"), th: w("throw third"), v: w("dive glove volleyball"), blends: w("swim skate slide track"), ends: w("bat net kick run"), long: w("basketball volleyball gymnastics") },
  Vehicles: { r: w("rocket raft ride"), s: w("bus"), l: w("lift wheel sail"), k: w("bike car canoe"), g: w("wagon garage"), f: w("ferry raft"), sh: w("ship"), ch: w("chain"), th: w("path"), v: w("van drive"), blends: w("train truck plane tractor"), ends: w("bike boat cab van"), long: w("motorcycle helicopter ambulance") },
  Home: { r: w("rug room roof"), s: w("soap sink house seat"), l: w("lamp lock ladder"), k: w("key cup kitchen couch"), g: w("rug garden mug"), f: w("fork sofa roof"), sh: w("shelf brush shower"), ch: w("chair couch kitchen"), th: w("bath tooth"), v: w("vase oven stove"), blends: w("spoon broom stairs blanket"), ends: w("bed cup rug mat"), long: w("computer umbrella telephone") },
};

/** What a therapist can add in one tap. */
export const themeWords = (theme: Theme, sound: Sound): string[] => BANK[theme][sound] ?? [];
export const themesFor = (sound: Sound): Theme[] => THEMES.filter((t) => themeWords(t, sound).length > 0);
