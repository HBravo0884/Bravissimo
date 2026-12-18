import { mod12, noteName, pc, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { MAJOR_SEMIS, sp, stackUp } from "./common";
import { seventh } from "./t08";
import { PLAIN, plainOf } from "./t18";

/** Diminished and Whole-Tone Scales (T22), book pages 210 to 216. Answers: Skills Check Key pages 53 and 54. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const tidy = (n: Spelled) => (Math.abs(n.acc) > 1 ? plainOf(n) : n);
/** The letters, unless they need C♭, F♭, E♯, B♯ or a double (the key writes Ddim7 as D F A♭ B). */
const nice = (n: Spelled) =>
  Math.abs(n.acc) > 1 || (n.acc === -1 && (n.letter === "C" || n.letter === "F")) || (n.acc === 1 && (n.letter === "E" || n.letter === "B")) ? plainOf(n) : n;
/** X3 as the key spells it. */
const KEY_MOVE: Record<string, string> = { "G:1": "B♭ C♭ D F", "G:2": "D♭ D F A♭", "G:3": "E F A♭ B" };
const plainPc = (x: number) => sp(PLAIN[mod12(x)]);

type Kind = "wt" | "hw" | "wh";
const KIND_NAME: Record<Kind, string> = { wt: "whole tone", hw: "half-whole", wh: "whole-half" };
/** Spelled so every chord tone keeps its name: 1 2 3 ♯4 ♯5 ♭7; 1 ♭9 ♯9 3 ♯11 5 13 ♭7; 1 2 ♭3 4 ♭5 ♭6 6 7. */
const SHAPE: Record<Kind, { steps: number[]; semis: number[] }> = {
  wt: { steps: [0, 1, 2, 3, 4, 6], semis: [0, 2, 4, 6, 8, 10] },
  hw: { steps: [0, 1, 1, 2, 3, 4, 5, 6], semis: [0, 1, 3, 4, 6, 7, 9, 10] },
  wh: { steps: [0, 1, 2, 3, 4, 5, 5, 6], semis: [0, 2, 3, 5, 6, 8, 9, 11] },
};
const spelled = (root: Spelled, k: Kind) => SHAPE[k].steps.map((s, i) => tidy(spellAbove(root, s, SHAPE[k].semis[i])));
/** By the plainest names, as the key writes rows 2 to 6 of exercise 1. */
const plainScale = (root: Spelled, k: Kind) => [root, ...SHAPE[k].semis.slice(1).map((x) => plainPc(pc(root) + x))];
/** The sheet prints the C and D flat rows spelled by function; the key writes the other rows by the plainest names. */
const shown = (root: Spelled, k: Kind) => (["C", "D♭"].includes(noteName(root)) ? spelled(root, k) : plainScale(root, k));

type Chord = "b9" | "s5" | "aug7" | "aug" | "dim7" | "alt" | "s11";
const symOf = (r: Spelled, c: Chord) => `${noteName(r)}${{ b9: "7♭9", s5: "7♯5", aug7: "+7", aug: "+", dim7: "dim7", alt: "7alt", s11: "7♯11" }[c]}`;
const FIT: Record<Chord, string> = { b9: "half-whole", s5: "whole tone", aug7: "whole tone", aug: "whole tone", dim7: "whole-half", alt: "altered", s11: "Lydian dominant" };

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "scale": {
      // Exercise 1, skills 1 and 2, page 1 and 2, X4: a scale from its root.
      const root = sp(a);
      const k = b as Kind;
      const ns = shown(root, k);
      return {
        prompt: `${noteName(root)} ${KIND_NAME[k]}, up from ${noteName(root)} (not the top note).`,
        help: k === "wt" ? "Six notes, all whole steps. Either name of a key is fine." : `Eight notes, ${k === "hw" ? "a half step first" : "a whole step first"}, then turn about. Either name of a key is fine.`,
        answer: { kind: "notes", notes: ns, anyName: true, cols: k === "wt" ? 3 : 4 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== ns.length) return "";
          const i = ns.findIndex((n, j) => pc(n) !== pc(g.notes[j]));
          if (i < 1) return "";
          const step = SHAPE[k].semis[i] - SHAPE[k].semis[i - 1];
          return `From ${noteName(ns[i - 1])} a ${step === 1 ? "half" : "whole"} step: ${noteName(ns[i])}. The pattern is ${k === "wt" ? "2 2 2 2 2 2" : k === "hw" ? "1 2 1 2 1 2 1 2" : "2 1 2 1 2 1 2 1"}.`;
        },
        label: `${noteName(root)} ${KIND_NAME[k]}`,
        answerText: said(ns),
        sound: stackUp([...ns, root], 55),
      };
    }
    case "wtof": {
      // Page 1: which of the two whole-tone scales a root belongs to.
      const root = sp(a);
      const inC = pc(root) % 2 === 0;
      return {
        prompt: `The whole-tone scale from ${noteName(root)}: the same six notes as which?`,
        help: "There are only two.",
        answer: { kind: "choice", options: ["the C scale", "the D♭ scale"], right: [inC ? "the C scale" : "the D♭ scale"], cols: 2 },
        why: () => (inC ? "C, D, E, F♯, G♯ and B♭ all share the C scale." : "D♭, E♭, F, G, A and B all share the D♭ scale."),
        label: `Whole tone from ${noteName(root)}`,
        sound: stackUp(plainScale(root, "wt"), 55),
      };
    }
    case "fits":
    case "fit5": {
      // Exercise 2, skill 3, page 3's table: which scale a chord takes.
      const root = sp(a);
      const c = b as Chord;
      const options = kind === "fit5" ? ["whole tone", "half-whole", "whole-half", "altered", "Lydian dominant"] : ["whole tone", "half-whole", "whole-half"];
      return {
        prompt: `${symOf(root, c)}: which scale?`,
        answer: { kind: "choice", options, right: [FIT[c]], cols: kind === "fit5" ? 2 : 3 },
        why: (g) => {
          if (g.kind === "choice" && c === "b9" && g.value === "whole tone") return "A 7♭9 keeps its plain 5th, and the whole-tone scale has none. The half-whole holds the flat 9 and the 5th.";
          return {
            b9: "A flat 9 with a plain 5th: the half-whole, from the root.",
            s5: "The 5th pushed up, nothing else bent: the whole-tone scale.",
            aug7: "The 5th pushed up, nothing else bent: the whole-tone scale.",
            aug: "An augmented triad lives in the whole-tone scale.",
            dim7: "A dim7: the whole-half, a whole step above each chord note.",
            alt: "Every note bent, the flat 13 too: the altered scale.",
            s11: "A dominant that stays, with a sharp 11: the Lydian dominant.",
          }[c];
        },
        label: `Scale for ${symOf(root, c)}`,
      };
    }
    case "inside": {
      // Exercise 3, skill 4, page 2: the dim7 inside a 7 flat 9.
      const root = sp(a);
      const dom = seventh(root, "dom7");
      const ns = [dom[1], dom[2], dom[3], spellAbove(root, 1, 1)];
      return {
        prompt: `${noteName(root)}7♭9 without its root: the dim7 left, bottom to top.`,
        help: "Either name of a key is fine.",
        answer: { kind: "notes", notes: ns, anyName: true },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length && pc(g.notes[0]) === pc(root)) return `Take the root away first: the dim7 starts on the 3rd, ${noteName(ns[0])}.`;
          return `${noteName(root)}7♭9 is ${said([root, ...ns])}. Without ${noteName(root)}: ${noteName(ns[0])}dim7, ${said(ns)}.`;
        },
        label: `The dim7 inside ${noteName(root)}7♭9`,
        answerText: `${noteName(ns[0])}dim7, ${said(ns)}`,
        sound: stackUp(ns, 55),
      };
    }
    case "same": {
      // Exercise 4: which C scale a half-whole is.
      const root = sp(a);
      const d = mod12(pc(root));
      const right = d % 3 === 0 ? "half-whole" : "whole-half";
      return {
        prompt: `${noteName(root)} half-whole: the same eight notes as C half-whole, or C whole-half?`,
        answer: { kind: "choice", options: ["half-whole", "whole-half"], right: [right], cols: 2 },
        why: () =>
          right === "half-whole"
            ? `${noteName(root)} is a minor 3rd step from C (C, E♭, F♯, A): the half-whole repeats every minor 3rd.`
            : `${noteName(root)} half-whole is ${said(plainScale(root, "hw"))}: the same eight notes as C whole-half.`,
        label: `${noteName(root)} half-whole is C ${right}`,
        sound: stackUp(plainScale(root, "hw"), 55),
      };
    }
    case "move": {
      // Skill 7, X3: the four-note idea moved up by minor 3rds.
      const root = sp(a);
      const n = Number(b);
      const shape = [root, spellAbove(root, 1, 1), spellAbove(root, 2, 4), spellAbove(root, 4, 7)];
      const ns = KEY_MOVE[`${a}:${n}`]?.split(" ").map(sp) ?? shape.map((x) => plainPc(pc(x) + 3 * n));
      return {
        prompt: `${said(shape)}, moved up ${n === 1 ? "a minor 3rd" : `${n} minor 3rds`}.`,
        help: "The diminished scale repeats every minor 3rd. Either name of a key is fine.",
        answer: { kind: "notes", notes: ns, anyName: true },
        why: (g) =>
          g.kind === "notes" && g.notes.length && pc(g.notes[0]) === mod12(pc(root) + 2 * n)
            ? "Each move there is a whole step. This scale comes back every minor 3rd: three half steps up each time."
            : `Every note up ${3 * n} half steps: ${said(ns)}.`,
        label: `${said(shape)} up ${n === 1 ? "a minor 3rd" : `${n} minor 3rds`}`,
        sound: stackUp(ns, 55),
      };
    }
    case "augpair": {
      // X1: the whole-tone scale as two augmented triads.
      const root = sp(a);
      const isC = pc(root) === 0;
      const t1 = [root, spellAbove(root, 2, 4), spellAbove(root, 4, 8)];
      const r2 = spellAbove(root, 1, 2);
      const t2 = isC ? [sp("D"), sp("F♯"), sp("B♭")] : [r2, spellAbove(r2, 2, 4), spellAbove(r2, 4, 8)].map(tidy);
      const ns = isC ? t2 : [...t1, ...t2];
      return {
        prompt: isC ? `C E G♯ and which augmented triad make the C whole-tone scale?` : `The other pair: the two augmented triads of the ${noteName(root)} whole-tone scale, from ${noteName(root)} and from ${noteName(r2)}.`,
        help: "Either name of a key is fine.",
        answer: { kind: "notes", notes: ns, anyName: true, cols: 3 },
        why: (g) => {
          if (g.kind === "notes" && g.notes.some((x, i) => i % 3 === 2 && pc(x) === mod12(pc(ns[i]) - 1))) return "Both triads are augmented: each 5th is raised, two whole steps above the 3rd.";
          return isC
            ? `A whole step up from C: ${said(t2)}, the other augmented triad of the scale.`
            : `${said(t1)} from ${noteName(root)}, then ${said(t2)} a whole step up: together the ${noteName(root)} whole-tone scale.`;
        },
        label: `Two augmented triads on ${noteName(root)}`,
        answerText: isC ? said(t2) : `${said(t1)} and ${said(t2)}`,
        sound: stackUp(ns, 55),
      };
    }
    case "dimpair": {
      // X2: the diminished scale as two dim7 chords.
      const root = sp(a);
      const k = b as Kind;
      const second = k === "hw" ? plainPc(pc(root) + 1) : plainPc(pc(root) + 2);
      const d1 = seventh(root, "dim7").map(nice);
      const d2 = seventh(second, "dim7").map(nice);
      return {
        prompt: `The two dim7 chords that make ${noteName(root)} ${KIND_NAME[k]}, each from the bottom.`,
        help: k === "hw" ? "The second starts a half step up. Either name of a key is fine." : "The second starts a whole step up. Either name of a key is fine.",
        answer: { kind: "notes", notes: [...d1, ...d2], labels: [`${noteName(root)}dim7`, "", "", "", `${noteName(second)}dim7`, "", "", ""], anyName: true, cols: 4 },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length === 8 && k === "hw" && pc(g.notes[4]) === mod12(pc(root) + 2))
            return `A dim7 a whole step up makes ${noteName(root)} whole-half. For half-whole, start the second a half step up: ${noteName(second)}.`;
          return `${noteName(root)}dim7 is ${said(d1)}; ${noteName(second)}dim7 is ${said(d2)}.`;
        },
        label: `Two dim7s for ${noteName(root)} ${KIND_NAME[k]}`,
        answerText: `${noteName(root)}dim7 (${said(d1)}) and ${noteName(second)}dim7 (${said(d2)})`,
        sound: [...stackUp(d1, 55), ...stackUp(d2, 55)],
      };
    }
    case "hear": {
      // Skill 5: major, whole tone or chromatic.
      const root = sp(a);
      const semis = b === "major" ? [...MAJOR_SEMIS, 12] : b === "wt" ? [0, 2, 4, 6, 8, 10, 12] : Array.from({ length: 13 }, (_, i) => i);
      const name = { major: "major", wt: "whole tone", chrom: "chromatic" }[b] ?? "major";
      const low = stackUp([root], 55)[0];
      return {
        prompt: "A scale, up. Major, whole tone or chromatic?",
        help: "Count the half steps you hear.",
        show: { play: { midis: semis.map((x) => low + x) } },
        answer: { kind: "choice", options: ["major", "whole tone", "chromatic"], right: [name], cols: 3 },
        why: () => (name === "major" ? "Two half steps, the rest whole: major." : name === "whole tone" ? "Six whole steps, no half step: whole tone." : "Twelve half steps: chromatic."),
        label: `Hear it: ${name} on ${noteName(root)}`,
        answerText: name,
      };
    }
    case "chord": {
      // Skill 6: augmented, dim7 or dominant 7.
      const root = sp(a);
      const name = { aug: "augmented", dim7: "dim7", dom7: "7" }[b] ?? "7";
      const ns = b === "aug" ? [root, spellAbove(root, 2, 4), spellAbove(root, 4, 8)] : seventh(root, b === "dim7" ? "dim7" : "dom7");
      return {
        prompt: "A chord. Augmented, dim7 or dominant 7?",
        show: { play: { chords: [stackUp(ns, 55)], stagger: 1 } },
        answer: { kind: "choice", options: ["augmented", "dim7", "7"], right: [name], cols: 3 },
        why: () => (name === "augmented" ? "Three notes, two major 3rds: augmented." : name === "dim7" ? "Four notes, all minor 3rds: dim7." : "A major triad with a flat 7: dominant 7."),
        label: `Hear the chord: ${name} on ${noteName(root)}`,
        answerText: name,
      };
    }
  }
  throw new Error(`T22: unknown item ${id}`);
}

const ROOTS = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
const KINDS: Kind[] = ["wt", "hw", "wh"];

export const T22: Chapter = {
  id: "t22",
  code: "T22",
  title: "Diminished and Whole-Tone Scales",
  pages: "book pages 210 to 216",
  steps: [
    {
      name: "The pages: two whole-tone scales, three diminished, which chord takes which",
      blurb: "Page 1's two whole-tone scales, page 2's half-whole and whole-half and the dim7 inside a 7♭9, page 3's table.",
      sheet: ["scale:C:wt", "scale:D♭:wt", "wtof:E", "wtof:A", "scale:C:hw", "scale:C:wh", "inside:G", ...["b9", "s5", "dim7", "alt", "s11"].map((c) => `fit5:C:${c}`)],
      pool: [...ROOTS.map((r) => `wtof:${r}`), ...["C", "F", "G", "B♭", "D"].flatMap((r) => ["b9", "s5", "dim7", "alt", "s11"].map((c) => `fit5:${r}:${c}`)), ...ROOTS.map((r) => `inside:${r}`)],
      perRound: 8,
    },
    {
      name: "1 Build the three",
      blurb: "D, E♭, G, A and B♭: whole tone, half-whole and whole-half.",
      sheet: ["D", "E♭", "G", "A", "B♭"].flatMap((r) => KINDS.map((k) => `scale:${r}:${k}`)),
      pool: ROOTS.flatMap((r) => KINDS.map((k) => `scale:${r}:${k}`)),
      perRound: 6,
    },
    {
      name: "2 Which scale fits",
      blurb: "Six chords: whole tone, half-whole or whole-half.",
      sheet: ["C:b9", "D:aug", "F:dim7", "G:s5", "B♭:b9", "E:dim7"].map((x) => `fits:${x}`),
      pool: ["C", "D", "E♭", "F", "G", "A", "B♭", "B"].flatMap((r) => ["b9", "s5", "aug7", "aug", "dim7"].map((c) => `fits:${r}:${c}`)),
      perRound: 8,
    },
    {
      name: "3 The chord inside the chord",
      blurb: "Four 7♭9 chords: the dim7 left without the root.",
      sheet: ["C", "D", "E", "A"].map((r) => `inside:${r}`),
      pool: ROOTS.map((r) => `inside:${r}`),
      perRound: 6,
    },
    {
      name: "4 The same eight notes",
      blurb: "Four half-whole scales: which C scale each one is.",
      sheet: ["E♭", "F♯", "D", "B"].map((r) => `same:${r}`),
      pool: ["E♭", "F♯", "A", "D", "F", "A♭", "B"].map((r) => `same:${r}`),
      perRound: 5,
    },
    {
      name: "5 At the piano",
      blurb: "Written here, played in the lesson: both whole-tone scales, the C diminished scales, the lick moved, then the scale and the chord by ear.",
      sheet: ["scale:C:wt", "scale:D♭:wt", "scale:C:hw", "scale:C:wh", "move:C:1", "hear:C:major", "hear:D:wt", "hear:E:chrom", "chord:C:aug", "chord:D:dim7", "chord:F:dom7"],
      pool: [
        ...["C", "D♭", "G", "F"].flatMap((r) => KINDS.map((k) => `scale:${r}:${k}`)),
        ...["C", "G", "F"].flatMap((r) => [1, 2, 3].map((n) => `move:${r}:${n}`)),
        ...["C", "D", "E", "F", "G", "A"].flatMap((r) => ["major", "wt", "chrom"].map((x) => `hear:${r}:${x}`)),
        ...["C", "D", "E", "F", "G", "A"].flatMap((r) => ["aug", "dim7", "dom7"].map((x) => `chord:${r}:${x}`)),
      ],
      perRound: 8,
    },
    {
      name: "X1 Two augmented triads",
      blurb: "Extra credit: the whole-tone scale as two augmented triads.",
      sheet: ["augpair:C", "augpair:D♭"],
    },
    {
      name: "X2 Two diminished sevenths",
      blurb: "Extra credit: the diminished scale as two dim7 chords.",
      sheet: ["dimpair:D:hw", "dimpair:C:wh"],
      pool: ROOTS.flatMap((r) => [`dimpair:${r}:hw`, `dimpair:${r}:wh`]),
      perRound: 4,
    },
    {
      name: "X3 The lick, moved",
      blurb: "Extra credit: G A♭ B D up a minor 3rd three times.",
      sheet: [1, 2, 3].map((n) => `move:G:${n}`),
      pool: ["C", "D", "E", "F", "G", "A", "B♭"].flatMap((r) => [1, 2, 3].map((n) => `move:${r}:${n}`)),
      perRound: 4,
    },
    {
      name: "X4 The ii V I with the spin",
      blurb: "Extra credit: over the G7♭9, G half-whole; then G whole tone to compare.",
      sheet: ["scale:G:hw", "scale:G:wt"],
    },
  ],
  skills: {
    A: [
      "scale:C:wt",
      "scale:D♭:wt",
      "scale:C:hw",
      "scale:C:wh",
      ...["D:b9", "F:aug7", "B:dim7", "A:s5", "E♭:b9", "G:dim7"].map((x) => `fits:${x}`),
      ...["C", "D", "E", "A"].map((r) => `inside:${r}`),
      ...["C:major", "D:wt", "E:chrom", "F:wt", "G:major", "A:chrom"].map((x) => `hear:${x}`),
      ...["C:aug", "D:dim7", "F:dom7", "G:dim7", "A:aug", "B♭:dom7"].map((x) => `chord:${x}`),
      "move:G:1",
      "move:G:2",
    ],
    B: [
      "scale:C:wt",
      "scale:D♭:wt",
      "scale:G:hw",
      "scale:G:wh",
      ...["C:s5", "A:b9", "D:dim7", "B♭:aug7", "F:b9", "E:dim7"].map((x) => `fits:${x}`),
      ...["G", "F", "B♭", "B"].map((r) => `inside:${r}`),
      ...["D:wt", "E:chrom", "F:major", "G:major", "A:wt", "C:chrom"].map((x) => `hear:${x}`),
      ...["C:dim7", "D:dom7", "E:aug", "G:dom7", "A:dim7", "F:aug"].map((x) => `chord:${x}`),
      "move:C:1",
      "move:C:2",
    ],
  },
  atLesson:
    "Skills 1 and 2 are played up and down with each hand; here you write the scales. Skills 5 and 6 are heard here as in the lesson. Skill 7 is played in time over the dominant; here you write the moved idea. Exercise 5 and Extra Credit X3 and X4 are played in the lesson.",
  item,
};
