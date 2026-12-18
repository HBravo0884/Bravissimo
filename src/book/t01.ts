import { noteName, pc, type Spelled } from "../music/triads";
import type { BookItem, Chapter, Given } from "./model";
import { at, between, givenNote, intervalByCount, intervalByShort, intervalUp, INTERVALS, ROOTS12, sp } from "./common";

/** Intervals (T01), book pages 30 to 35. Answers: Skills Check Key pages 5 and 6. */

const NAMES = INTERVALS.filter((i) => i.n >= 0).map((i) => i.name);
const FIRST = ["Minor 2nd", "Major 2nd", "Minor 3rd", "Major 3rd", "Perfect 4th", "Tritone", "Perfect 5th", "Octave"];
const SONG_OPTIONS = ["Unison", "Minor 2nd", "Major 2nd", "Minor 3rd", "Major 3rd", "Perfect 4th", "Tritone", "Perfect 5th", "Octave"];

/** Two notes on the keys: going up, or going down (X1). */
function pair(a: Spelled, b: Spelled, down: boolean) {
  const lo = down ? b : a;
  const hi = down ? a : b;
  const n = between(lo, hi);
  const start = [60, 53, 55, 57, 62].find((s) => {
    const x = at(lo, s);
    return x + n + 1 < s + 24;
  })!;
  const x = at(lo, start);
  const y = x + n + 1;
  return { n, x, y, start, marks: { [x]: down ? ("tone" as const) : ("root" as const), [y]: down ? ("root" as const) : ("tone" as const) } };
}

const countWhy = (right: number) => (g: Given) => {
  if (g.kind !== "number") return "";
  if (g.n === right + 1 || g.n === right + 2) return "Too many: leave out the green key and the red key. Count only the keys between them.";
  if (g.n < right) return "Too few: count the black keys between them as well.";
  return "Count every key in between, black and white, without the two you play.";
};

function item(id: string): BookItem {
  const [kind, a, b, c] = id.split(":");
  switch (kind) {
    case "count":
    case "name":
    case "see": {
      const x = sp(a);
      const y = sp(b);
      const down = c === "down";
      const p = pair(x, y, down);
      const iv = intervalByCount(p.n);
      const dir = down ? "down to" : "up to";
      const show = { keys: { start: p.start, octaves: 2 as const, labels: true, marks: p.marks } };
      if (kind === "count")
        return {
          prompt: `${noteName(x)} ${dir} ${noteName(y)}: how many keys in between?`,
          help: "Green is where you start, red where you land. Count black and white.",
          show,
          answer: { kind: "number", n: p.n, from: 0, to: 11 },
          why: countWhy(p.n),
          label: `${noteName(x)} ${dir} ${noteName(y)}, count`,
          sound: down ? [p.y, p.x] : [p.x, p.y],
        };
      return {
        prompt: kind === "see" ? `${noteName(x)} ${dir} ${noteName(y)}: name it.` : `${noteName(x)} ${dir} ${noteName(y)}, ${p.n} keys in between: name it.`,
        help: kind === "see" ? "Count the keys in between first." : undefined,
        show,
        answer: { kind: "choice", options: FIRST.includes(iv.name) ? FIRST : NAMES, right: [iv.name] },
        why: (g) => {
          if (g.kind !== "choice") return "";
          if (down) return `Count down from ${noteName(x)}: the same distance as ${noteName(y)} up to ${noteName(x)}.`;
          const gi = INTERVALS.find((i) => i.name === g.value);
          if (gi && Math.abs(gi.n - p.n) === 1) return "One row out on the table. Count again, then read the name across.";
          return "The count gives the name: 0 minor 2nd, 1 major 2nd, 2 minor 3rd, 3 major 3rd, 6 perfect 5th.";
        },
        label: `${noteName(x)} ${dir} ${noteName(y)}, ${iv.name}`,
        sound: down ? [p.y, p.x] : [p.x, p.y],
      };
    }
    case "tname": {
      const n = Number(a);
      const iv = intervalByCount(n);
      return {
        prompt: `${n} key${n === 1 ? "" : "s"} in between: what is it called?`,
        answer: { kind: "choice", options: NAMES, right: [iv.name], cols: 3 },
        why: (g) => {
          const gi = g.kind === "choice" ? INTERVALS.find((i) => i.name === g.value) : undefined;
          return gi && Math.abs(gi.n - n) === 1 ? "Close: that name sits one row away on the table. Count again." : "From C: the count of keys in between gives the name.";
        },
        label: `${n} in between`,
        sound: [60, 61 + n],
      };
    }
    case "tcount": {
      const iv = INTERVALS.find((i) => i.name === a)!;
      return {
        prompt: `${iv.name}: how many keys in between?`,
        answer: { kind: "number", n: iv.n, from: 0, to: 11 },
        why: countWhy(iv.n),
        label: `${iv.name}, count`,
        sound: [60, 61 + iv.n],
      };
    }
    case "from": {
      const x = sp(a);
      const iv = intervalByShort(b);
      const y = intervalUp(x, b);
      return {
        prompt: iv.n >= 0 ? `From ${noteName(x)}, a ${iv.name.toLowerCase()} up: where do you land?` : `From ${noteName(x)}, a unison: which key?`,
        help: iv.n >= 0 ? `${iv.n} key${iv.n === 1 ? "" : "s"} in between. A black key: either name is right.` : "The same key twice.",
        answer: { kind: "notes", notes: [y], anyName: true },
        why: (g) => {
          const n = givenNote(g);
          if (!n) return "";
          const got = (pc(n) - pc(x) + 12) % 12 - 1;
          if (got === 2 && iv.n === 3) return "That is a minor 3rd: two keys in between. A major 3rd has three. Black keys count too.";
          if (got === 3 && iv.n === 2) return "That is a major 3rd: three keys in between. A minor 3rd has two.";
          return "Count the black keys too: every key between the two.";
        },
        label: `${iv.short} from ${noteName(x)}`,
        answerText: iv.n >= 0 ? undefined : noteName(x),
        sound: [60 + pc(x), 60 + pc(x) + iv.n + 1],
      };
    }
    case "flip": {
      const iv = intervalByShort(a);
      const flip = intervalByCount(10 - iv.n);
      return {
        prompt: `Flip a ${iv.name.toLowerCase()}: what is it now?`,
        help: "Turn it over: the bottom note goes up an octave. The two counts add up to 10.",
        answer: { kind: "choice", options: NAMES, right: [flip.name], cols: 3 },
        why: () => `A ${iv.name.toLowerCase()} has ${iv.n} in between, so its flip has ${10 - iv.n}: the two counts add up to 10.`,
        label: `Flip ${iv.short}`,
      };
    }
    case "song": {
      const iv = INTERVALS.find((i) => i.song === a)!;
      return {
        prompt: `${a}: which interval starts it?`,
        help: "The table's songs, sung from the first two notes.",
        answer: { kind: "choice", options: SONG_OPTIONS, right: [iv.name], cols: 3 },
        why: () => `${a} is the ${iv.name.toLowerCase()} on the table.`,
        label: `${a}`,
        sound: [60, 60 + iv.n + 1],
      };
    }
  }
  throw new Error(`T01: unknown item ${id}`);
}

const pairs = (list: string) => list.split(",").map((s) => s.trim().split(" "));
const cn = (ps: string[][], down = false) => ps.flatMap(([x, y]) => [`count:${x}:${y}${down ? ":down" : ""}`, `name:${x}:${y}${down ? ":down" : ""}`]);
/** Exercise 4's six: the unison, then m2, M2, m3, M3 and P5. */
const SIX = ["unison", "m2", "M2", "m3", "M3", "P5"];

const UP_POOL = ROOTS12.flatMap((r) => ["m2", "M2", "m3", "M3", "P4", "P5"].map((s) => [r, `${noteName(intervalUp(sp(r), s))}`]));

export const T01: Chapter = {
  id: "t01",
  code: "T01",
  title: "Intervals",
  pages: "book pages 30 to 35",
  steps: [
    {
      name: "1 Count, then name it",
      blurb: "Every key between green and red, black and white.",
      sheet: cn(pairs("G B, A C, D♭ A♭, A B♭, D E, E A")),
      pool: UP_POOL.filter(([r]) => !r.includes("♭") && !r.includes("♯")).flatMap(([x, y]) => [`count:${x}:${y}`, `name:${x}:${y}`]),
    },
    {
      name: "2 Start on a black key",
      blurb: "The count works the same from a black key.",
      sheet: cn(pairs("A♭ C, C♯ E, B♭ F, E♭ F, F♯ G, D♭ G♭")),
      pool: UP_POOL.filter(([r]) => r.length > 1).flatMap(([x, y]) => [`count:${x}:${y}`, `name:${x}:${y}`]),
    },
    {
      name: "3 The table, both ways",
      blurb: "The name for each count, the count for each name.",
      sheet: ["tname:0", "tname:2", "tname:5", "tname:6", "tcount:Major 2nd", "tcount:Major 3rd", "tcount:Perfect 4th", "tcount:Octave"],
      pool: [...Array.from({ length: 12 }, (_, i) => `tname:${i}`), ...NAMES.map((n) => `tcount:${n}`)],
    },
    {
      name: "4 The six from three more keys",
      blurb: "Where you land; a black key takes either name.",
      sheet: ["G", "F", "D"].flatMap((r) => SIX.map((s) => `from:${r}:${s}`)),
      pool: ROOTS12.flatMap((r) => SIX.map((s) => `from:${r}:${s}`)),
    },
    {
      name: "X1 Going down",
      blurb: "Extra credit: the same count, going down.",
      sheet: cn(pairs("C A, E C, D G, F E, B G, G F"), true),
      pool: UP_POOL.flatMap(([x, y]) => [`count:${y}:${x}:down`, `name:${y}:${x}:down`]),
    },
    {
      name: "X2 Flip it",
      blurb: "Extra credit: the two counts of a flip add up to 10.",
      sheet: ["M2", "m3", "P5", "TT"].map((s) => `flip:${s}`),
      pool: ["m2", "M2", "m3", "M3", "P4", "TT", "P5", "m6", "M6", "m7", "M7"].map((s) => `flip:${s}`),
      perRound: 6,
    },
  ],
  skills: {
    A: [
      "count:C:E♭", "count:D:A", "count:F:B♭", "count:A:B",
      "tname:0", "tname:3", "tname:6", "tcount:Major 2nd", "tcount:Perfect 4th", "tcount:Octave",
      ...["P5", "m3", "M2", "unison", "M3", "m2"].map((s) => `from:C:${s}`),
      "from:D:M3", "from:B♭:P5", "from:E:m3", "from:A♭:M2",
      "see:G:B", "see:D♭:E♭", "see:A:E", "see:B:D", "see:C:F",
      "song:Twinkle, Twinkle", "song:When the Saints", "song:Greensleeves", "song:the Jaws theme",
      "name:A:F:down", "name:C:G:down", "name:E:D:down",
      "flip:M3", "flip:m2", "flip:P4", "flip:M6",
    ],
    B: [
      "count:E:G", "count:B♭:D", "count:G:D", "count:C♯:D♯",
      "tname:2", "tname:5", "tname:8", "tcount:Minor 2nd", "tcount:Major 3rd", "tcount:Minor 7th",
      ...["m2", "M3", "unison", "P5", "M2", "m3"].map((s) => `from:C:${s}`),
      "from:A:m3", "from:E♭:M3", "from:G:P5", "from:F♯:m2",
      "see:F:A", "see:C♯:E", "see:D:E", "see:E♭:B♭", "see:A:D",
      "song:Happy Birthday", "song:Jingle Bells", "song:Amazing Grace", "song:Over the Rainbow",
      "name:G:E:down", "name:F:D:down", "name:A:D:down",
      "flip:m3", "flip:M2", "flip:P5", "flip:m6",
    ],
  },
  atLesson: "Skill 3 and skill 6 are also played up from C at the piano, and Extra Credit X3 (naming by ear) counts a run seen on the drill's screen.",
  item,
};
