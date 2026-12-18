import { noteName, pc, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { chordMidis, chordsOf, givenNote, majorOf, NUMERALS, qualityOfNumeral, sp } from "./common";

/** The Number System (T04), book pages 49 to 54. Answers: Skills Check Key pages 10 and 11. */

const NAMES = ["Tonic", "Supertonic", "Mediant", "Subdominant", "Dominant", "Submediant", "Leading tone"];
const JOBS: Record<string, string> = { "1": "home", "4": "the step away", "5": "the lean" };
const CASE = { maj: "major", min: "minor", dim: "diminished", aug: "augmented" } as const;

const TUNES: Record<string, { name: string; degrees: number[] }> = {
  twinkle: { name: "Twinkle, Twinkle", degrees: [1, 1, 5, 5, 6, 6, 5] },
  mary: { name: "Mary Had a Little Lamb", degrees: [3, 2, 1, 2, 3, 3, 3] },
  ode: { name: "Ode to Joy", degrees: [3, 3, 4, 5, 5, 4, 3, 2] },
};

const LOOPS: Record<string, string[]> = { "1564": ["I", "V", "vi", "IV"], "251": ["ii", "V", "I"] };
const MIRROR: Record<string, { below: number; above: number; names: [string, string]; say: string }> = {
  step: { below: 7, above: 2, names: ["leading tone", "supertonic"], say: "a step" },
  "3rd": { below: 6, above: 3, names: ["submediant", "mediant"], say: "a 3rd" },
  "5th": { below: 4, above: 5, names: ["subdominant", "dominant"], say: "a 5th" },
};

const scaleMidis = (key: Spelled) => majorOf(key).map((n) => 60 + pc(n) + (pc(n) < pc(key) ? 12 : 0));

function sharpsLine(key: Spelled) {
  const acc = majorOf(key).filter((n) => n.acc !== 0);
  return acc.length ? `${noteName(key)} major has ${acc.map(noteName).join(" ")}.` : `${noteName(key)} major has no sharps or flats.`;
}

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "deg": {
      // Exercise 1 and skill 1: a degree of a key.
      const key = sp(a);
      const d = Number(b);
      const sc = majorOf(key);
      const right = sc[d - 1];
      return {
        prompt: `${noteName(key)} major: degree ${d}?`,
        help: "Home is 1.",
        answer: { kind: "notes", notes: [right] },
        why: (g) => {
          const x = givenNote(g);
          if (x && pc(x) === pc(sc[d % 7])) return "One letter too high: home is 1, not 0. Count again from home.";
          if (x && x.letter === right.letter) return sharpsLine(key);
          return `Say the scale from ${noteName(key)}, one number for each note, up to ${d}.`;
        },
        label: `${noteName(key)} major, degree ${d}`,
        sound: [scaleMidis(key)[d - 1]],
      };
    }
    case "dname": {
      const d = Number(a);
      return {
        prompt: `Degree ${d}: its name?`,
        answer: { kind: "choice", options: NAMES, right: [NAMES[d - 1]], cols: 2 },
        why: (g) => {
          if (g.kind !== "choice") return "";
          if ((d === 4 && g.value === "Dominant") || (d === 5 && g.value === "Subdominant")) return "Dominant and subdominant swapped? The one with sub is the one under home.";
          return "Tonic is home, 1. Go up from there: supertonic, mediant, subdominant, dominant, submediant, leading tone.";
        },
        label: `The name of ${d}`,
      };
    }
    case "job":
      return {
        prompt: `The job of ${a}?`,
        answer: { kind: "choice", options: ["home", "the step away", "the lean"], right: [JOBS[a]], cols: 3 },
        why: () => "1 is where the music rests; 5 leans back toward it; 4 is the step away.",
        label: `The job of ${a}`,
      };
    case "why": {
      if (a === "dom")
        return {
          prompt: "Why dominant? The dominant sits how far above home?",
          answer: { kind: "choice", options: ["a step", "a 3rd", "a 4th", "a 5th"], right: ["a 5th"], cols: 2 },
          why: () => "Count up from home, home being 1: the dominant is degree 5.",
          label: "Why dominant",
        };
      if (a === "sub")
        return {
          prompt: "Why subdominant? It sits a 5th from home, which way?",
          answer: { kind: "choice", options: ["above home", "below home"], right: ["below home"], cols: 2 },
          why: () => "Count down five notes from home: you land on degree 4.",
          label: "Why subdominant",
        };
      return {
        prompt: "Sub means what?",
        answer: { kind: "choice", options: ["under", "over", "next to", "after"], right: ["under"], cols: 2 },
        why: () => "A submarine goes under the water.",
        label: "Sub means",
      };
    }
    case "case": {
      // Skill 4: the case of a numeral gives the quality.
      const q = qualityOfNumeral(a);
      return {
        prompt: `${a}: major, minor or diminished?`,
        help: "Capitals are major, small letters minor, the little circle diminished.",
        answer: { kind: "choice", options: ["major", "minor", "diminished"], right: [CASE[q]], cols: 3 },
        why: () => "Read the case: capitals major, small letters minor; the circle means diminished.",
        label: `The case of ${a}`,
      };
    }
    case "ch": {
      // Exercise 3 and skill 5: numeral to chord in a key.
      const key = sp(a);
      const all = chordsOf(key);
      const i = NUMERALS.indexOf(b as (typeof NUMERALS)[number]);
      const c = all[i];
      const flip = c.q === "maj" ? [`${noteName(c.root)}m`] : c.q === "min" ? [noteName(c.root)] : [`${noteName(c.root)}m`, noteName(c.root)];
      const white = c.root.acc !== 0 ? [`${c.root.letter}${c.q === "maj" ? "" : c.q === "min" ? "m" : "dim"}`] : [];
      const near = [all[(i + 1) % 7].name, all[(i + 6) % 7].name];
      const options = [...new Set([c.name, ...flip, ...white, ...near])].sort();
      return {
        prompt: `${noteName(key)} major: the ${b} chord?`,
        answer: { kind: "choice", options, right: [c.name], cols: 3 },
        why: (g) => {
          if (g.kind !== "choice") return "";
          if (g.value.replace(/m$|dim$/, "") === noteName(c.root)) return `Right letter. Now read the case of ${b}: ${CASE[c.q]}.`;
          if (white.includes(g.value)) return sharpsLine(key);
          return `${b} is degree ${i + 1}. Count up the ${noteName(key)} scale from home to ${i + 1}.`;
        },
        label: `${b} in ${noteName(key)}`,
        sound: chordMidis(c.root, c.q),
      };
    }
    case "tune": {
      // Exercise 4, X3, skill 6: a tune by its numbers.
      const t = TUNES[a];
      const key = sp(b);
      const sc = majorOf(key);
      const ns = t.degrees.map((d) => sc[d - 1]);
      return {
        prompt: `${t.name} in ${noteName(key)}: write it.`,
        help: `By numbers: ${t.degrees.join(" ")}.`,
        answer: { kind: "notes", notes: ns, labels: t.degrees.map(String) },
        why: (g) => {
          if (g.kind !== "notes") return "";
          const k = g.notes.findIndex((x, j) => !(x.letter === ns[j].letter && x.acc === ns[j].acc));
          if (k >= 0 && g.notes[k].letter === ns[k].letter) return sharpsLine(key);
          return `Number the ${noteName(key)} scale first, home as 1, then read the numbers.`;
        },
        label: `${t.name} in ${noteName(key)}`,
        sound: t.degrees.map((d) => scaleMidis(key)[d - 1]),
      };
    }
    case "ofs": {
      // Skill 7: 1, 4 and 5 without the scale.
      const key = sp(a);
      const sc = majorOf(key);
      return {
        prompt: `${noteName(key)} major: 1, 4 and 5?`,
        answer: { kind: "notes", notes: [sc[0], sc[3], sc[4]], labels: ["1", "4", "5"] },
        why: () => "4 is the subdominant, a 5th below home; 5 the dominant, a 5th above.",
        label: `1, 4 and 5 in ${noteName(key)}`,
      };
    }
    case "mirror": {
      // X1: the names mirror around home.
      const key = sp(a);
      const m = MIRROR[b];
      const sc = majorOf(key);
      return {
        prompt: `${noteName(key)} major, ${m.say} from home: the ${m.names[0]} below, the ${m.names[1]} above.`,
        answer: { kind: "notes", notes: [sc[m.below - 1], sc[m.above - 1]], labels: ["below", "above"] },
        why: () => "Up and down swapped? The names with sub sit under home.",
        label: `${noteName(key)} mirror, ${m.say}`,
      };
    }
    case "loop": {
      // X2: the loops written as chords.
      const key = sp(a);
      const all = chordsOf(key);
      const nums = LOOPS[b];
      const right = nums.map((n) => all[NUMERALS.indexOf(n as (typeof NUMERALS)[number])].name);
      return {
        prompt: `${nums.join(" ")} in ${noteName(key)} major.`,
        help: "Tap the chords in order.",
        answer: { kind: "seq", tokens: all.map((c) => c.name).sort(), right, labels: nums },
        why: () => "A major chord where a small-letter numeral is: read the case.",
        label: `${nums.join(" ")} in ${noteName(key)}`,
      };
    }
  }
  throw new Error(`T04: unknown item ${id}`);
}

const KEYS4 = ["C", "G", "D", "A"];

export const T04: Chapter = {
  id: "t04",
  code: "T04",
  title: "The Number System",
  pages: "book pages 49 to 54",
  steps: [
    {
      name: "1 Find the degree in any key",
      blurb: "Degrees 1, 2, 4, 5 and 6 of G, D and A major.",
      sheet: ["G", "D", "A"].flatMap((k) => [1, 2, 4, 5, 6].map((d) => `deg:${k}:${d}`)),
      pool: KEYS4.flatMap((k) => [1, 2, 3, 4, 5, 6, 7].map((d) => `deg:${k}:${d}`)),
    },
    {
      name: "2 The seven names, and the three jobs",
      blurb: "Tonic to leading tone; home, the step away, the lean.",
      sheet: [...[1, 2, 3, 4, 5, 6, 7].map((d) => `dname:${d}`), "job:1", "job:4", "job:5", "why:dom", "why:sub", "why:under"],
    },
    {
      name: "3 Read the case",
      blurb: "Each chord of G major from its numeral.",
      sheet: NUMERALS.map((n) => `ch:G:${n}`),
      pool: [...KEYS4.flatMap((k) => NUMERALS.map((n) => `ch:${k}:${n}`)), ...NUMERALS.map((n) => `case:${n}`)],
    },
    {
      name: "4 The song travels",
      blurb: "Twinkle by its numbers in G, D and A.",
      sheet: ["G", "D", "A"].map((k) => `tune:twinkle:${k}`),
      pool: KEYS4.map((k) => `tune:twinkle:${k}`),
      perRound: 3,
    },
    {
      name: "X1 The mirror behind the names",
      blurb: "Extra credit: below and above home in G major.",
      sheet: ["step", "3rd", "5th"].map((m) => `mirror:G:${m}`),
      pool: ["G", "D", "A"].flatMap((k) => ["step", "3rd", "5th"].map((m) => `mirror:${k}:${m}`)),
      perRound: 6,
    },
    {
      name: "X2 The loops in real keys",
      blurb: "Extra credit: I V vi IV and ii V I in G and D.",
      sheet: ["loop:G:1564", "loop:G:251", "loop:D:1564", "loop:D:251"],
      pool: KEYS4.flatMap((k) => [`loop:${k}:1564`, `loop:${k}:251`]),
      perRound: 4,
    },
    {
      name: "X3 Number a melody",
      blurb: "Extra credit: Mary and Ode to Joy in G and D.",
      sheet: ["tune:mary:G", "tune:ode:G", "tune:mary:D", "tune:ode:D"],
      pool: KEYS4.flatMap((k) => [`tune:mary:${k}`, `tune:ode:${k}`]),
      perRound: 4,
    },
  ],
  skills: {
    A: [
      "deg:G:4", "deg:D:5", "deg:A:2", "deg:G:6",
      ...[5, 2, 7, 4, 6].map((d) => `dname:${d}`),
      "job:1", "job:4", "job:5", "why:dom", "why:sub",
      ...["IV", "ii", "vii°", "V", "vi"].map((n) => `case:${n}`),
      "ch:G:V", "ch:D:ii", "ch:A:IV", "ch:C:vi", "ch:G:I",
      "tune:twinkle:C", "tune:twinkle:G", "tune:twinkle:D",
      ...["G", "D", "A", "C"].map((k) => `ofs:${k}`),
    ],
    B: [
      "deg:D:4", "deg:A:5", "deg:G:2", "deg:D:6",
      ...[3, 6, 1, 5, 2].map((d) => `dname:${d}`),
      "job:5", "job:1", "job:4", "why:sub", "why:dom",
      ...["iii", "I", "vi", "vii°", "IV"].map((n) => `case:${n}`),
      "ch:D:V", "ch:A:vi", "ch:G:ii", "ch:C:IV", "ch:A:I",
      "tune:twinkle:C", "tune:twinkle:A", "tune:twinkle:G",
      ...["A", "C", "G", "D"].map((k) => `ofs:${k}`),
    ],
  },
  atLesson: "Exercise 5 and skills 1, 5, 6 and 7 are also played at the piano; X4 (numerals by ear) counts a run seen on the drill's screen.",
  item,
};
