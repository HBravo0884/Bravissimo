import { noteName, sameNote, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter, Given } from "./model";
import { sp, stackUp } from "./common";

/** Extensions: 9, 11 and 13 (T17), book pages 168 to 174. Answers: Skills Check Key pages 41 and 42. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
/** Degrees above a root as [letter steps, half steps]: 9 is the 2nd, 11 the 4th, 13 the 6th. */
const DEG: Record<string, [number, number]> = {
  "1": [0, 0], "3": [2, 4], "♭3": [2, 3], "5": [4, 7], "♭5": [4, 6], "7": [6, 11], "♭7": [6, 10],
  "9": [1, 2], "11": [3, 5], "♯11": [3, 6], "13": [5, 9], "4": [3, 5],
};
/** Each chord this sheet writes, as its degrees bottom to top. */
const RECIPE: Record<string, string[]> = {
  maj7: ["1", "3", "5", "7"],
  "7": ["1", "3", "5", "♭7"],
  m7: ["1", "♭3", "5", "♭7"],
  maj9: ["1", "3", "5", "7", "9"],
  "9": ["1", "3", "5", "♭7", "9"],
  m9: ["1", "♭3", "5", "♭7", "9"],
  m11: ["1", "♭3", "5", "♭7", "9", "11"],
  "13": ["1", "3", "5", "♭7", "9", "13"],
  maj13: ["1", "3", "5", "7", "9", "13"],
  "maj7♯11": ["1", "3", "5", "7", "♯11"],
  "9sus4": ["1", "4", "5", "♭7", "9"],
  add9: ["1", "3", "5", "9"],
};
const up = (root: Spelled, d: string) => spellAbove(root, DEG[d][0], DEG[d][1]);
function parse(sym: string) {
  const m = /^([A-G][♯♭]?)(.*)$/.exec(sym)!;
  const kind = m[2];
  if (!RECIPE[kind]) throw new Error(`T17: no chord ${sym}`);
  return { root: sp(m[1]), kind };
}
export const notesOfChord = (sym: string) => {
  const { root, kind } = parse(sym);
  return RECIPE[kind].map((d) => up(root, d));
};
/** Left hand the root low, right hand the rest stacked from about middle C. */
const voiced = (ns: Spelled[]) => [stackUp([ns[0]], 41)[0], ...stackUp(ns.slice(1), 55)];

function chordWhy(sym: string) {
  const { root, kind } = parse(sym);
  const ns = notesOfChord(sym);
  return (g: Given) => {
    if (g.kind !== "notes" || g.notes.length !== ns.length) return "";
    const i = ns.findIndex((n, k) => !sameNote(n, g.notes[k]));
    if (i < 0) return "";
    const d = RECIPE[kind][i];
    if (d === "♯11") return "On a major chord the 11 is raised a half step: a plain 4th would sit a half step over the 3rd.";
    if (d === "9" || d === "11" || d === "13") return `The ${d}th is the ${{ "9": "2nd", "11": "4th", "13": "6th" }[d]} note of ${noteName(root)} major, an octave up: ${noteName(ns[i])}.`;
    if (kind === "13" && g.notes.some((n) => sameNote(n, up(root, "11")))) return "A 13 chord leaves the 11 out.";
    return `Start from the seventh chord, ${said(ns.slice(0, 4))}, then add the color notes on top.`;
  };
}

const FITS: Record<string, string> = { maj7: "9, ♯11, 13", "7": "9, 13", m7: "9, 11", "7sus4": "9 (the 11 is the sus)", ø: "11, sometimes 9" };
const FIT_OPTIONS = ["9, ♯11, 13", "9, 13", "9, 11", "9 (the 11 is the sus)", "11, sometimes 9"];
const FIT_WHY: Record<string, string> = {
  maj7: "On a major 7 the plain 11 clashes with the 3rd, so it is raised.",
  "7": "On a dominant the plain 11 clashes with the 3rd; 9 and 13 sit well.",
  m7: "On a minor 7 the 11 is the best color; the 13 is rare.",
  "7sus4": "The sus already has the 4th, the 11, in it: add the 9th.",
  ø: "Its flat 5 is already its color: the 11, sometimes the 9.",
};
const OVER = ["Em7", "Em7♭5", "Gm7", "E♭maj7", "Gmaj7", "Am7"];
const OVER_RIGHT: Record<string, string[]> = { Cmaj9: ["Em7"], C9: ["Em7♭5"], Cm11: ["Gm7", "E♭maj7"], C13: ["Em7♭5"] };

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "up": {
      // Exercise 1, skill 1: the 9th, 11th and 13th of a root.
      const root = sp(a);
      const ns = ["9", "11", "13"].map((d) => up(root, d));
      return {
        prompt: `${noteName(root)}: its 9th, 11th and 13th.`,
        help: "The 2nd, 4th and 6th of its major scale, an octave up.",
        answer: { kind: "notes", notes: ns, labels: ["9th", "11th", "13th"] },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length === 3 && g.notes[0] && !sameNote(g.notes[0], ns[0]) && g.notes[0].letter === ns[0].letter) return `The 9th is a scale step, not a count of keys: it is the 2nd note of ${noteName(root)} major, ${noteName(ns[0])}.`;
          return `${noteName(root)} major is ${said([0, 1, 2, 3, 4, 5, 6].map((i) => up(root, ["1", "9", "3", "11", "5", "13", "7"][i])))}: take its 2nd, 4th and 6th.`;
        },
        label: `Upstairs on ${noteName(root)}`,
        sound: [stackUp([root], 48)[0], ...[14, 17, 21].map((x) => stackUp([root], 48)[0] + x)],
      };
    }
    case "nine": {
      // Page 1's table: the 9th alone.
      const root = sp(a);
      const n = up(root, "9");
      return {
        prompt: `${noteName(root)}: its 9th?`,
        answer: { kind: "notes", notes: [n] },
        why: () => `The 2nd note of ${noteName(root)} major, an octave up.`,
        label: `The 9th of ${noteName(root)}`,
      };
    }
    case "chord": {
      // Exercises 1 and 2, skill 3, pages 1 to 3: write a chord from its symbol.
      const ns = notesOfChord(a);
      const { kind: k } = parse(a);
      return {
        prompt: `${a}: the notes, bottom to top.`,
        help: k === "13" ? "A 13 leaves the 11 out." : k === "maj7♯11" ? "The 11 is raised." : k === "add9" ? "A triad with a 9th, no 7th." : undefined,
        answer: { kind: "notes", notes: ns, labels: RECIPE[k] },
        why: chordWhy(a),
        label: a,
        answerText: said(ns),
        sound: voiced(ns),
      };
    }
    case "nines": {
      // Skill 2: maj9, 9, m9 on one root.
      const root = noteName(sp(a));
      const syms = [`${root}maj9`, `${root}9`, `${root}m9`];
      const rows = syms.map(notesOfChord);
      return {
        prompt: `${syms.join(", ")}: each chord, bottom to top.`,
        help: "Only the 3rd and the 7th change; the 9th stays.",
        answer: { kind: "notes", notes: rows.flat(), labels: syms.flatMap((s) => [s, "", "", "", ""]), cols: 5 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 15) return "";
          const k = rows.findIndex((r, i) => !r.every((n, j) => sameNote(n, g.notes[i * 5 + j])));
          if (k < 0) return "";
          return `${syms[k]} is ${said(rows[k])}.`;
        },
        label: `The 9ths on ${root}`,
        answerText: rows.map(said).join(", "),
        sound: rows.flatMap(voiced),
      };
    }
    case "fit": {
      // Exercise 3, skill 4: which extensions fit.
      const q = a === "half" ? "ø" : a;
      const chord = b ? `${b}${q === "7" ? "7" : q}` : q;
      return {
        prompt: b ? `${chord}: the extensions that fit well?` : `On a ${q === "7" ? "7 (dominant)" : q} chord: the extensions that fit well?`,
        answer: { kind: "choice", options: FIT_OPTIONS, right: [FITS[q]] },
        why: () => FIT_WHY[q],
        label: `What fits ${chord}`,
      };
    }
    case "avoid": {
      // Exercise 4, skill 6: the 4th on a major 7, and the note it becomes raised.
      const root = sp(a);
      const four = up(root, "11");
      const raised = up(root, "♯11");
      return {
        prompt: `${noteName(root)}maj7: the note to avoid holding, then the note it becomes when raised.`,
        answer: { kind: "notes", notes: [four, raised], labels: ["avoid", "raised"] },
        why: () => `The avoid note is the 4th, ${noteName(four)}: a half step above the 3rd, ${noteName(up(root, "3"))}. Raise it a half step.`,
        label: `Avoid on ${noteName(root)}maj7`,
        answerText: `avoid ${noteName(four)}, raise it to ${noteName(raised)}`,
        sound: voiced([root, up(root, "3"), up(root, "5"), up(root, "7"), raised]),
      };
    }
    case "hearnum": {
      // Skill 5: a root and a note above it, 9th, 11th or 13th.
      const root = sp(b);
      const low = stackUp([root], 48)[0];
      const above = low + { "9": 14, "11": 17, "13": 21 }[a]!;
      return {
        prompt: "A root, then a note above it. The 9th, 11th or 13th?",
        help: "Fold it down an octave in your head: a 2nd, a 4th or a 6th?",
        show: { play: { midis: [low, above, low, above], stagger: 0.7 } },
        answer: { kind: "choice", options: ["9th", "11th", "13th"], right: [`${a}th`], cols: 3 },
        why: () => `It was ${noteName(up(root, a))} over ${noteName(root)}: the ${{ "9": "2nd", "11": "4th", "13": "6th" }[a]} an octave up.`,
        label: `Hear the number (${a}th on ${noteName(root)})`,
        answerText: `${a}th`,
      };
    }
    case "drop": {
      // Skill 7: a 13 chord in four notes over the root.
      const ns = notesOfChord(a);
      const { root } = parse(a);
      const four = [up(root, "3"), up(root, "♭7"), up(root, "9"), up(root, "13")];
      return {
        prompt: `${a} with the root in the left hand: the four notes for the right hand, bottom to top.`,
        help: "Drop the root and the 5th; keep the 3rd, the 7th and the color.",
        answer: { kind: "notes", notes: four, labels: ["3", "♭7", "9", "13"] },
        why: () => `${a} is ${said(ns)}. The root is in the left hand and the 5th adds nothing: what is left, from the 3rd up.`,
        label: `${a} in four notes`,
        answerText: said(four),
        sound: [stackUp([root], 41)[0], ...stackUp(four, 55)],
      };
    }
    case "rootless": {
      // X1: Dm9, G13, Cmaj9 with no root in the right hand.
      const key = sp(a);
      const ii = spellAbove(key, 1, 2);
      const v = spellAbove(key, 4, 7);
      const rows = [
        ["♭3", "5", "♭7", "9"].map((d) => up(ii, d)),
        ["♭7", "9", "3", "13"].map((d) => up(v, d)),
        ["3", "5", "7", "9"].map((d) => up(key, d)),
      ];
      const syms = [`${noteName(ii)}m9`, `${noteName(v)}13`, `${noteName(key)}maj9`];
      return {
        prompt: `${syms.join(", ")}: the right hand's four notes each, no root.`,
        help: "One note moves at each change.",
        answer: { kind: "notes", notes: rows.flat(), labels: syms.flatMap((s) => [s, "", "", ""]), cols: 4 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 12) return "";
          const k = rows.findIndex((r, i) => !r.every((n, j) => sameNote(n, g.notes[i * 4 + j])));
          if (k <= 0) return k === 0 ? `${syms[0]} without its root, from the 3rd: ${said(rows[0])}.` : "";
          const moved = rows[k - 1].findIndex((n, j) => !sameNote(n, rows[k][j]));
          return `From ${said(rows[k - 1])}, only ${noteName(rows[k - 1][moved])} moves, to ${noteName(rows[k][moved])}.`;
        },
        label: `The ii V I in ${noteName(key)}, color on`,
        answerText: rows.map(said).join(", "),
        sound: rows.flatMap((r, i) => [stackUp([[ii, v, key][i]], 41)[0], ...stackUp(r, 55)]),
      };
    }
    case "two": {
      // X2: the 9th and the 13th (the 11th on a m7).
      const { root, kind: q } = parse(a);
      const sym = `${noteName(root)}${q === "m7" ? "m11" : q === "7" ? "13" : "maj13"}`;
      const ns = notesOfChord(sym);
      return {
        prompt: `${a}: add the 9th and the ${q === "m7" ? "11th" : "13th"}. All six notes, bottom to top.`,
        answer: { kind: "notes", notes: ns, labels: RECIPE[parse(sym).kind] },
        why: chordWhy(sym),
        label: `${a}, two colors`,
        answerText: said(ns),
        sound: voiced(ns),
      };
    }
    case "over": {
      // X4: the top four notes as a chord of their own.
      const ns = notesOfChord(a);
      return {
        prompt: `${a} is ${said(ns)}. Above the C, which chord do the top notes make?`,
        help: "Read the notes over the root as a seventh chord of their own.",
        answer: { kind: "choice", options: OVER, right: OVER_RIGHT[a], cols: 3 },
        why: () => `Leave the C to the bass and read ${said(ns.slice(1))} as a stack of thirds.`,
        label: `${a} over C`,
        answerText: OVER_RIGHT[a].join(" or "),
        sound: voiced(ns),
      };
    }
  }
  throw new Error(`T17: unknown item ${id}`);
}

const ROOTS = ["C", "F", "G", "B♭", "D", "E♭", "A", "E", "A♭"];
const ALL_KINDS = ["maj9", "9", "m9", "m11", "13", "maj7♯11"];
const HEAR_A = ["9", "13", "11", "9", "11", "13"].map((n) => `hearnum:${n}:C`);
const HEAR_B = ["13", "9", "11", "13", "9", "11"].map((n) => `hearnum:${n}:F`);

export const T17: Chapter = {
  id: "t17",
  code: "T17",
  title: "Extensions: 9, 11 and 13",
  pages: "book pages 168 to 174",
  steps: [
    {
      name: "The pages: keep stacking thirds",
      blurb: "The 9th on six roots, the 11th and the 13th, which colors fit which chord, and the chart symbols.",
      sheet: [
        ...["F", "G", "B♭", "D", "E♭"].flatMap((r) => [`nine:${r}`, `chord:${r}maj9`, `chord:${r}9`, `chord:${r}m9`]),
        ...["Cm11", "C13", "Cmaj7♯11"].map((s) => `chord:${s}`),
        ...["maj7", "7", "m7", "7sus4", "half"].map((q) => `fit:${q}`),
        ...["C9", "Cmaj9", "C9sus4", "Cadd9"].map((s) => `chord:${s}`),
      ],
      pool: [...ROOTS.flatMap((r) => [`nine:${r}`, ...ALL_KINDS.map((k) => `chord:${r}${k}`)]), ...["maj7", "7", "m7", "7sus4", "half"].map((q) => `fit:${q}`)],
      perRound: 10,
    },
    {
      name: "1 Upstairs numbers",
      blurb: "F, G, B♭, D and E♭: the 9th, 11th and 13th, then the maj9 and the 13 chord.",
      sheet: ["F", "G", "B♭", "D", "E♭"].flatMap((r) => [`up:${r}`, `chord:${r}maj9`, `chord:${r}13`]),
      pool: ROOTS.flatMap((r) => [`up:${r}`, `chord:${r}maj9`, `chord:${r}13`]),
      perRound: 9,
    },
    {
      name: "2 Read the symbol",
      blurb: "Six chords from a chart: C13, Fm11, G9, B♭maj9, Dm9, E♭maj7♯11.",
      sheet: ["C13", "Fm11", "G9", "B♭maj9", "Dm9", "E♭maj7♯11"].map((s) => `chord:${s}`),
      pool: ROOTS.flatMap((r) => ALL_KINDS.map((k) => `chord:${r}${k}`)),
      perRound: 8,
    },
    {
      name: "3 Which extensions fit",
      blurb: "Gmaj7, G7, Gm7, Fmaj7, F7, Fm7.",
      sheet: ["maj7:G", "7:G", "m7:G", "maj7:F", "7:F", "m7:F"].map((x) => `fit:${x}`),
      pool: ["maj7", "7", "m7", "7sus4", "half"].map((q) => `fit:${q}`).concat(ROOTS.flatMap((r) => ["maj7", "7", "m7"].map((q) => `fit:${q}:${r}`))),
      perRound: 6,
    },
    {
      name: "4 The avoid note",
      blurb: "Cmaj7, Fmaj7, Gmaj7, B♭maj7: the 4th to avoid, and the note it becomes raised.",
      sheet: ["C", "F", "G", "B♭"].map((r) => `avoid:${r}`),
      pool: ROOTS.map((r) => `avoid:${r}`),
      perRound: 6,
    },
    {
      name: "5 The 9ths and the ear",
      blurb: "Written here, played in the lesson: maj9, 9 and m9 on C, F and G; C13 in four notes; then the 9th, 11th or 13th by ear.",
      sheet: ["nines:C", "nines:F", "nines:G", "drop:C13", ...HEAR_A.slice(0, 4)],
      pool: [...["C", "F", "G", "D", "B♭"].map((r) => `nines:${r}`), ...["C13", "G13", "F13", "D13", "B♭13"].map((s) => `drop:${s}`), ...ROOTS.flatMap((r) => ["9", "11", "13"].map((n) => `hearnum:${n}:${r}`))],
      perRound: 8,
    },
    {
      name: "X1 The ii V I with the color on",
      blurb: "Extra credit: Dm9, G13, Cmaj9 with no root in the right hand.",
      sheet: ["rootless:C"],
      pool: ["C", "F", "B♭", "G", "D", "E♭"].map((k) => `rootless:${k}`),
      perRound: 3,
    },
    {
      name: "X2 Two colors each",
      blurb: "Extra credit: the 9th and the 13th (the 11th on a m7) on six chords.",
      sheet: ["Dm7", "G7", "Fmaj7", "Am7", "B♭7", "E♭maj7"].map((s) => `two:${s}`),
      pool: ROOTS.flatMap((r) => ["maj7", "7", "m7"].map((q) => `two:${r}${q}`)),
      perRound: 6,
    },
    {
      name: "X3 The pop 9th",
      blurb: "Extra credit: Cadd9, Fadd9, Gadd9, then with the 7ths put back.",
      sheet: ["Cadd9", "Fadd9", "Gadd9", "Cmaj9", "Fmaj9", "G9"].map((s) => `chord:${s}`),
    },
    {
      name: "X4 A triad over a bass note",
      blurb: "Extra credit: Cmaj9, C9, Cm11 and C13, read as a chord over C.",
      sheet: ["Cmaj9", "C9", "Cm11", "C13"].map((s) => `over:${s}`),
    },
  ],
  skills: {
    A: [
      ...["F", "G", "D", "B♭"].map((r) => `up:${r}`),
      ...["C", "F", "G"].map((r) => `nines:${r}`),
      ...["C13", "Fm11", "G9", "B♭maj9", "Dm9"].map((s) => `chord:${s}`),
      ...["maj7", "7", "m7", "7sus4"].map((q) => `fit:${q}`),
      ...HEAR_A,
      "avoid:C",
      "drop:C13",
    ],
    B: [
      ...["E♭", "A", "E", "A♭"].map((r) => `up:${r}`),
      ...["G", "C", "F"].map((r) => `nines:${r}`),
      ...["F13", "Gm11", "C9", "E♭maj9", "Am9"].map((s) => `chord:${s}`),
      ...["7", "m7", "maj7", "half"].map((q) => `fit:${q}`),
      ...HEAR_B,
      "avoid:F",
      "drop:G13",
    ],
  },
  atLesson:
    "Skills 2 and 7 are played with two hands, skill 6 is said at the piano with the clash heard; here you write the notes. Exercise 5 and Extra Credit X1 and X3 are played in the lesson.",
  item,
};
