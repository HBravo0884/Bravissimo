import type { Letter } from "../music/pitch";
import { keyNames, noteName, pc, sameNote } from "../music/triads";
import type { BookItem, Chapter, Given } from "./model";
import { FLATS, givenNote, otherName, SHARPS, sp, WHITE } from "./common";

/** Find the Notes (T00), book pages 8 to 14. Answers: Skills Check Key pages 1 and 2. */

const GROUP_HINT: Record<Letter, string> = {
  C: "C sits just below the group of two black keys.",
  D: "D sits in the middle of the group of two black keys.",
  E: "E sits just above the group of two black keys.",
  F: "F sits just below the group of three black keys.",
  G: "G sits between the first two of the group of three.",
  A: "A sits between the last two of the group of three.",
  B: "B sits just above the group of three black keys.",
};

const blackNames = (m: number) => keyNames(m).filter((n) => n.acc !== 0);

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "count": {
      // Exercise 1: how many Cs, how many Fs on the pictured keyboard (C2 to C5).
      const L = a as Letter;
      const n = L === "C" ? 4 : 3;
      return {
        prompt: `How many ${L}s are on this keyboard?`,
        help: "Find each group of black keys first.",
        show: { keys: { start: 36, octaves: 3, closeTop: true, labels: false } },
        answer: { kind: "number", n, from: 0, to: 6 },
        why: () => GROUP_HINT[L] + " Look for every group, low to high.",
        label: `How many ${L}s`,
      };
    }
    case "find": {
      const L = a as Letter;
      const start = Number(b);
      return {
        prompt: `Tap a ${L}.`,
        help: "No letters on the keys: the black keys show you where you are.",
        show: { keys: { start, labels: false } },
        answer: { kind: "key", pcs: [pc({ letter: L, acc: 0 })] },
        why: () => GROUP_HINT[L],
        label: `Find ${L}`,
        answerText: L,
      };
    }
    case "name": {
      const m = Number(a);
      const names = keyNames(m);
      const black = names[0].acc !== 0;
      const both = black ? blackNames(m) : [names[0]];
      return {
        prompt: black ? "Name the marked key: both names." : "Name the marked key.",
        help: black ? "A black key has two names: the sharp of the key below, the flat of the key above." : undefined,
        show: { keys: { start: 60, labels: false, marks: { [m]: "hint" } } },
        answer: { kind: "notes", notes: both, anyOrder: true },
        why: (g) => {
          if (black) return "Climb up from the white key below for the sharp name; sink down from the white key above for the flat name.";
          const n = givenNote(g);
          return n ? GROUP_HINT[names[0].letter as Letter] : "";
        },
        label: black ? `Both names of ${noteName(both[0])}` : `Name ${noteName(names[0])}`,
        sound: [m],
      };
    }
    case "both": {
      // Skill 3: point to a black key, give both names.
      const m = Number(a);
      const both = blackNames(m);
      return {
        prompt: "Give both names of the marked key.",
        show: { keys: { start: 60, labels: true, marks: { [m]: "hint" } } },
        answer: { kind: "notes", notes: both, anyOrder: true },
        why: () => "The sharp name comes from the white key below, the flat name from the white key above.",
        label: `Both names of ${noteName(both[0])}`,
        sound: [m],
      };
    }
    case "other": {
      const n = sp(a);
      const o = otherName(n);
      return {
        prompt: `${noteName(n)} is the same key as what?`,
        help: "Two names, one key.",
        answer: { kind: "notes", notes: [o] },
        why: (g) => {
          const x = givenNote(g);
          if (x && sameNote(x, n)) return "That is the name you were given. Give its other name.";
          const swapped = x && x.acc === n.acc ? "Sharp and flat swapped? " : "";
          return n.acc > 0
            ? `${swapped}${noteName(n)} climbed up from ${n.letter}; its flat name sinks down from the white key above.`
            : `${swapped}${noteName(n)} sank down from ${n.letter}; its sharp name climbs up from the white key below.`;
        },
        label: `${noteName(n)} = ${noteName(o)}`,
        sound: [60 + pc(n)],
      };
    }
    case "half": {
      const up = a === "up";
      const n = sp(b);
      const target = 60 + pc(n) + (up ? 1 : -1);
      const names = keyNames(target);
      // The label rides to where you land: up gives the sharp (or the plain white name), down the flat.
      const right = names[0].acc === 0 ? names[0] : names.find((x) => x.acc === (up ? 1 : -1))!;
      return {
        prompt: `${up ? "Up" : "Down"} a half step from ${noteName(n)}: which key?`,
        help: "A half step is the very next key, black or white.",
        answer: { kind: "notes", notes: [right] },
        why: (g) => {
          const x = givenNote(g);
          if (x && pc(x) === pc(right)) return `Right key. The label rides to where you land: ${up ? "going up gives the sharp" : "going down gives the flat"}, ${noteName(right)}.`;
          if (["E", "B"].includes(n.letter) && up && n.acc === 0) return `${noteName(n)} to the next white key has no black key between, so the very next key is white.`;
          if (["F", "C"].includes(n.letter) && !up && n.acc === 0) return `${noteName(n)} down to the next white key has no black key between, so the very next key is white.`;
          return "Take the very next key, not two keys away.";
        },
        label: `${up ? "Up" : "Down"} from ${noteName(n)}`,
        sound: [60 + pc(n), target],
      };
    }
    case "play": {
      const n = sp(a);
      return {
        prompt: `Play ${noteName(n)}: tap it.`,
        help: n.acc > 0 ? "Sharps climb up." : n.acc < 0 ? "Flats sink down." : undefined,
        show: { keys: { start: 60, labels: true } },
        answer: { kind: "key", pcs: [pc(n)] },
        why: (g: Given) => {
          if (g.kind !== "key") return "";
          return n.acc > 0
            ? `${noteName(n)} is the very next key UP from ${n.letter}.`
            : n.acc < 0
              ? `${noteName(n)} is the very next key DOWN from ${n.letter}.`
              : GROUP_HINT[n.letter as Letter];
        },
        label: `Play ${noteName(n)}`,
        answerText: noteName(n),
      };
    }
    case "x1": {
      const n = sp(a);
      const white = keyNames(60 + pc(n))[0];
      return {
        prompt: `${noteName(n)} is which white key?`,
        help: "A sharp is still the very next key up, a flat the very next key down, even when that key is white.",
        answer: { kind: "notes", notes: [white] },
        why: () => `A sharp or a flat can be a white key: it is always the very next key. From ${n.letter}, go one key ${n.acc > 0 ? "up" : "down"}.`,
        label: `${noteName(n)} = ${noteName(white)}`,
        sound: [60 + pc(n)],
      };
    }
    case "oct": {
      // X2: octave names; middle C (C4) has a dot.
      const m = Number(a);
      const n = keyNames(m)[0];
      const oct = Math.floor(m / 12) - 1;
      const options = [2, 3, 4, 5].filter((o) => o * 12 + 12 + pc(n) <= 72 && o * 12 + 12 + pc(n) >= 36).map((o) => `${noteName(n)}${o}`);
      return {
        prompt: "Name the marked key with its octave.",
        help: "Middle C, with the dot, is C4. Each octave starts on C.",
        show: { keys: { start: 36, octaves: 3, closeTop: true, labels: false, dots: [60], marks: { [m]: "hint" } } },
        answer: { kind: "choice", options, right: [`${noteName(n)}${oct}`] },
        why: () => "The number goes up at every C, not at A. Start at middle C, the dot: C4.",
        label: `Octave name ${noteName(n)}${oct}`,
        sound: [m],
      };
    }
  }
  throw new Error(`T00: unknown item ${id}`);
}

const STARTS = [60, 65, 67, 62];

export const T00: Chapter = {
  id: "t00",
  code: "T00",
  title: "Find the Notes",
  pages: "book pages 8 to 14",
  steps: [
    {
      name: "1 Find every C, then every F",
      blurb: "How many on the keyboard; then find them with no letters.",
      sheet: ["count:C", "count:F"],
      pool: [...WHITE.flatMap((L) => STARTS.map((s) => `find:${L}:${s}`)), "count:C", "count:F"],
    },
    {
      name: "2 Name the keys",
      blurb: "White keys by name; black keys both ways.",
      sheet: [62, 69, 66, 71, 64, 63, 67, 70].map((m) => `name:${m}`),
      pool: Array.from({ length: 12 }, (_, i) => `name:${60 + i}`),
    },
    {
      name: "3 Two names, one key",
      blurb: "Each black key's other name.",
      sheet: ["C♯", "E♭", "F♯", "G♯", "B♭"].map((x) => `other:${x}`),
      pool: [...SHARPS, ...FLATS].map((x) => `other:${x}`),
    },
    {
      name: "4 The very next key",
      blurb: "Half steps up and down, and the name you land on.",
      sheet: ["half:up:E", "half:up:B", "half:up:G", "half:down:F", "half:down:C", "half:down:D"],
      pool: [...WHITE.map((L) => `half:up:${L}`), ...SHARPS.map((x) => `half:up:${x}`), ...WHITE.map((L) => `half:down:${L}`), ...FLATS.map((x) => `half:down:${x}`)],
    },
    {
      name: "X1 White keys with sharp and flat names",
      blurb: "Extra credit: E♯, B♯, C♭, F♭.",
      sheet: ["E♯", "B♯", "C♭", "F♭"].map((x) => `x1:${x}`),
      pool: ["E♯", "B♯", "C♭", "F♭"].map((x) => `x1:${x}`),
      perRound: 4,
    },
    {
      name: "X2 Octave names",
      blurb: "Extra credit: middle C is C4.",
      sheet: ["oct:36", "oct:43", "oct:48", "oct:52", "oct:60", "oct:69", "oct:72"],
      pool: [36, 38, 40, 41, 43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72].map((m) => `oct:${m}`),
    },
  ],
  skills: {
    A: [
      "find:C:65", "find:C:60", "find:C:67",
      ...["G", "D", "A", "F", "B", "E"].map((L) => `name:${60 + pc({ letter: L as Letter, acc: 0 })}`),
      ...[66, 70, 61, 63].map((m) => `both:${m}`),
      ...["E♭", "F♯", "B♭", "C♯", "A♭"].map((x) => `play:${x}`),
      "half:up:E", "half:up:B", "half:up:G", "half:down:F", "half:down:C",
    ],
    B: [
      "find:C:67", "find:C:62", "find:C:65",
      ...["E", "C", "A", "G", "D", "F"].map((L) => `name:${60 + pc({ letter: L as Letter, acc: 0 })}`),
      ...[68, 61, 66, 70].map((m) => `both:${m}`),
      ...["D♭", "G♯", "E♭", "A♯", "F♯"].map((x) => `play:${x}`),
      "half:up:B", "half:up:E", "half:up:A", "half:down:C", "half:down:F",
    ],
  },
  atLesson: "Skill 6 (finger numbers), skills 7 and 8 (the five-finger patterns, blocked and broken chords) and Extra Credit X3 and X4 are played at the lesson.",
  item,
};

