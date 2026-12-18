import { noteName, pc, type Spelled } from "../music/triads";
import { FLAT_ORDER, MAJOR_KEYS, SHARP_ORDER } from "../music/staff";
import type { BookItem, Chapter } from "./model";
import { givenNote, majorOf, sp } from "./common";

/** The Circle of Fifths (T06), book pages 61 to 67. Answers: Skills Check Key pages 14 and 15. */

/** The wheel clockwise from C; the bottom stop has two names. */
const WHEEL = ["C", "G", "D", "A", "E", "B", "F♯", "D♭", "A♭", "E♭", "B♭", "F"];
const BOTTOM = "F♯/G♭";
const stopOf = (name: string) => (name === "G♭" ? 6 : WHEEL.indexOf(name));

function keyInfo(name: string) {
  const k = MAJOR_KEYS.find((x) => x.name === name);
  if (!k) throw new Error(`T06: no key ${name}`);
  return k;
}

/** A key's sharps or flats, in order. */
function signature(name: string): Spelled[] {
  const k = keyInfo(name);
  if (!k.type) return [];
  return (k.type === "sharp" ? SHARP_ORDER : FLAT_ORDER).slice(0, k.count).map((letter) => ({ letter, acc: k.type === "sharp" ? 1 : -1 }));
}

const what = (name: string) => (keyInfo(name).type === "flat" ? "flats" : "sharps");

function item(id: string): BookItem {
  const [kind, a, b, c] = id.split(":");
  switch (kind) {
    case "count": {
      const k = keyInfo(a);
      return {
        prompt: `${a} major: how many ${k.type === "flat" ? "flats" : "sharps"}?`,
        help: "Clockwise, one more sharp at each stop; backwards, one more flat.",
        answer: { kind: "number", n: k.count, from: 0, to: 7 },
        why: () => (k.type === "flat" ? "Count the stops backwards from C: one more flat at each." : "Count the stops clockwise from C: one more sharp at each."),
        label: `${a} major, how many`,
      };
    }
    case "walk": {
      const n = Number(b);
      const cw = c === "cw";
      const land = WHEEL[(stopOf(a) + (cw ? n : -n) + 24) % 12];
      const bottom = land === "F♯";
      return {
        prompt: `${n === 1 ? "One stop" : n === 2 ? "Two stops" : "Three stops"} ${cw ? "clockwise" : "backwards"} from ${a}: which key?`,
        help: "Clockwise is a fifth up; backwards a fifth down.",
        answer: { kind: "notes", notes: [sp(land)], anyName: bottom },
        why: () => (cw ? "Clockwise goes a fifth up each stop, toward the sharps." : "Backwards goes a fifth down each stop, toward the flats."),
        label: `${n} ${cw ? "clockwise" : "back"} from ${a}`,
        answerText: bottom ? BOTTOM : land,
      };
    }
    case "order": {
      const sharps = a === "sharps";
      const ns = (sharps ? SHARP_ORDER : FLAT_ORDER).slice(0, 6).map((letter) => ({ letter, acc: sharps ? 1 : -1 }));
      return {
        prompt: `The six ${a}, in order.`,
        help: sharps ? "Fat Cats Go Down Alleys Eating..." : "BEAD, Go Catch...",
        answer: { kind: "notes", notes: ns, labels: ns.map((_, i) => String(i + 1)) },
        why: () => "Say the whole list from the start, every time.",
        label: `The ${a} in order`,
      };
    }
    case "sig": {
      const ns = signature(a);
      return {
        prompt: `${a} major: its ${what(a)}, in order.`,
        answer: { kind: "notes", notes: ns, labels: ns.map((_, i) => String(i + 1)) },
        why: () => "Start the list from the beginning and stop at the count: no skipping in the middle.",
        label: `${a} major's ${what(a)}`,
      };
    }
    case "newest": {
      const k = keyInfo(a);
      const sc = majorOf(sp(a));
      const right = k.type === "flat" ? sc[3] : sc[6];
      return {
        prompt: `Going to ${a} major: its newest ${k.type === "flat" ? "flat" : "sharp"}?`,
        help: "New sharp: one key below the new home. New flat: home's 4.",
        answer: { kind: "notes", notes: [right] },
        why: (g) => {
          const x = givenNote(g);
          if (x && pc(x) === pc(right)) return `Right key, other name: every letter once in the scale, so it is ${noteName(right)}.`;
          return k.type === "flat" ? "The newest flat is home's 4, not the last flat you see." : "The newest sharp is one key below the new home.";
        },
        label: `Newest in ${a}`,
      };
    }
    case "scale": {
      const ns = majorOf(sp(a));
      return {
        prompt: `${a} major: write the scale.`,
        help: `Its ${what(a)} from the wheel first.`,
        answer: { kind: "notes", notes: ns, labels: ["1", "2", "3", "4", "5", "6", "7"] },
        why: (g) => {
          if (g.kind !== "notes") return "";
          const letters = new Set(g.notes.map((x) => x.letter));
          if (letters.size < 7) return "A letter twice, another skipped: every letter once, then add the sharps or flats.";
          return `Write the letters ${ns.map((x) => x.letter).join(" ")}, then add ${a} major's ${what(a)}.`;
        },
        label: `${a} major scale`,
      };
    }
    case "read": {
      // X2: the key from its signature.
      const count = Number(a);
      const type = b as "sharp" | "flat";
      const k = MAJOR_KEYS.find((x) => x.type === type && x.count === count)!;
      return {
        prompt: "Which major key has this signature?",
        help: type === "sharp" ? "Up one key from the last sharp." : count === 1 ? "One flat: learn it by heart." : "Home is the flat before the last one.",
        show: { staff: { clef: "treble", notes: [], layout: "single", keySig: { type, count } } },
        answer: { kind: "notes", notes: [sp(k.name)] },
        why: () => (type === "flat" ? "Home is the flat before the last one, not the last one." : "Go up one key from the last sharp."),
        label: `${count} ${type}${count > 1 ? "s" : ""}`,
      };
    }
    case "rel": {
      // X3: the minor key on the 6th note.
      const key = sp(a);
      const six = majorOf(key)[5];
      return {
        prompt: `${a} major shares its signature with which minor key?`,
        help: "Its 6th note.",
        answer: { kind: "notes", notes: [six] },
        why: () => `Count six scale notes from ${a}, not six keys.`,
        label: `${a} major's minor`,
        answerText: `${noteName(six)} minor`,
      };
    }
    case "wheel": {
      // Skill 1: the twelve stops from memory.
      const fromBottom = a === "bottom";
      const order = fromBottom ? [...WHEEL.slice(6), ...WHEEL.slice(0, 6)] : WHEEL;
      const shown = (x: string) => (x === "F♯" ? BOTTOM : x);
      const right = order.slice(1).map(shown);
      return {
        prompt: fromBottom ? `The wheel clockwise from the bottom stop, ${BOTTOM}.` : "The wheel clockwise from C.",
        help: "Tap each stop in order.",
        answer: { kind: "seq", tokens: WHEEL.map(shown).filter((x) => x !== shown(order[0])).sort(), right },
        why: () => "Clockwise is a fifth up each time: C G D A...",
        label: fromBottom ? "The wheel from the bottom" : "The wheel from C",
      };
    }
  }
  throw new Error(`T06: unknown item ${id}`);
}

const SHARP_KEYS = ["G", "D", "A", "E", "B", "F♯"];
const FLAT_KEYS = ["F", "B♭", "E♭", "A♭", "D♭", "G♭"];

export const T06: Chapter = {
  id: "t06",
  code: "T06",
  title: "The Circle of Fifths",
  pages: "book pages 61 to 67",
  steps: [
    {
      name: "1 Fill in the wheel",
      blurb: "The count at each stop, then walk it.",
      sheet: [...SHARP_KEYS, ...FLAT_KEYS].map((k) => `count:${k}`).concat(["walk:A:1:cw", "walk:E♭:1:back", "walk:F:2:cw", "walk:E:2:back", "walk:D:3:cw", "walk:B♭:3:back"]),
      pool: [...[...SHARP_KEYS, ...FLAT_KEYS].map((k) => `count:${k}`), ...WHEEL.flatMap((k) => [1, 2, 3].flatMap((n) => [`walk:${k}:${n}:cw`, `walk:${k}:${n}:back`]))],
    },
    {
      name: "2 Name the sharps or flats, in order",
      blurb: "The two orders, then six keys.",
      sheet: ["order:sharps", "order:flats", ...["A", "E♭", "B", "A♭", "E", "G♭"].map((k) => `sig:${k}`)],
      pool: ["order:sharps", "order:flats", ...[...SHARP_KEYS, ...FLAT_KEYS].map((k) => `sig:${k}`)],
    },
    {
      name: "3 The newest sharp, the newest flat",
      blurb: "Eight keys: one key below home, or home's 4.",
      sheet: ["A", "E", "B", "F♯", "F", "E♭", "A♭", "G♭"].map((k) => `newest:${k}`),
      pool: [...SHARP_KEYS, ...FLAT_KEYS].map((k) => `newest:${k}`),
    },
    {
      name: "4 Write out what you find there",
      blurb: "E, B♭, B and A♭ major.",
      sheet: ["E", "B♭", "B", "A♭"].map((k) => `scale:${k}`),
      pool: [...SHARP_KEYS, ...FLAT_KEYS].map((k) => `scale:${k}`),
      perRound: 4,
    },
    { name: "X1 Seven sharps, seven flats", blurb: "Extra credit: C♯ major and C♭ major.", sheet: ["scale:C♯", "scale:C♭"], perRound: 2 },
    {
      name: "X2 Read it backwards",
      blurb: "Extra credit: the key from its signature.",
      sheet: ["read:4:sharp", "read:2:flat", "read:1:sharp", "read:5:flat", "read:5:sharp", "read:1:flat"],
      pool: [1, 2, 3, 4, 5, 6].flatMap((n) => [`read:${n}:sharp`, `read:${n}:flat`]),
      perRound: 6,
    },
    {
      name: "X3 The minor key that shares it",
      blurb: "Extra credit: each key's 6th note.",
      sheet: ["G", "D", "F", "B♭", "A", "E♭"].map((k) => `rel:${k}`),
      pool: ["C", ...SHARP_KEYS.slice(0, 5), ...FLAT_KEYS.slice(0, 5)].map((k) => `rel:${k}`),
      perRound: 6,
    },
  ],
  skills: {
    A: [
      "wheel:C",
      "walk:G:2:cw", "walk:E♭:1:back", "walk:A:3:cw", "walk:F:2:back",
      "order:sharps", "order:flats",
      "count:D", "sig:D", "count:A♭", "sig:A♭", "count:E", "sig:E", "count:B♭", "sig:B♭",
      ...["G", "D♭", "D", "B♭"].map((k) => `newest:${k}`),
      "scale:A", "scale:E♭",
    ],
    B: [
      "wheel:bottom",
      "walk:D:2:cw", "walk:A♭:1:back", "walk:C:3:back", "walk:B:1:cw",
      "order:flats", "order:sharps",
      "count:A", "sig:A", "count:E♭", "sig:E♭", "count:B", "sig:B", "count:D♭", "sig:D♭",
      ...["E", "A♭", "F♯", "F"].map((k) => `newest:${k}`),
      "scale:D", "scale:D♭",
    ],
  },
  atLesson: "Skill 1 is drawn on paper, skill 5 asks for the rule out loud, and skill 7 (home keys from C to E and C to A♭, naming the sharps or flats) is played at the piano.",
  item,
};
