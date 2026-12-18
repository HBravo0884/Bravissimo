import { noteName, sameNote, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter, Given } from "./model";
import { sp, stackUp } from "./common";

/** The Jazz Left Hand (TE3), book pages 175 to 181. Answers: Skills Check Key pages 43 and 44. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const DEG: Record<string, [number, number]> = {
  "1": [0, 0], "3": [2, 4], "♭3": [2, 3], "5": [4, 7], "♭5": [4, 6], "6": [5, 9], "7": [6, 11], "♭7": [6, 10],
  "9": [1, 2], "13": [5, 9], "♭13": [5, 8], "♭10": [2, 3],
};
const up = (root: Spelled, d: string) => spellAbove(root, DEG[d][0], DEG[d][1]);
type Form = "A" | "B";
/** The rootless forms: the ii and the I take 3 5 7 9 (A) or 7 9 3 5 (B); the V7 takes 7 9 3 13 (A) or 3 13 7 9 (B). */
const SHAPE: Record<Form, { m7: string[]; dom: string[]; maj7: string[] }> = {
  A: { m7: ["♭3", "5", "♭7", "9"], dom: ["♭7", "9", "3", "13"], maj7: ["3", "5", "7", "9"] },
  B: { m7: ["♭7", "9", "♭3", "5"], dom: ["3", "13", "♭7", "9"], maj7: ["7", "9", "3", "5"] },
};
function twoFiveOne(key: Spelled) {
  const ii = spellAbove(key, 1, 2);
  const v = spellAbove(key, 4, 7);
  return { ii, v, i: key, syms: [`${noteName(ii)}m7`, `${noteName(v)}7`, `${noteName(key)}maj7`], colors: [`${noteName(ii)}m9`, `${noteName(v)}13`, `${noteName(key)}maj9`] };
}
function forms(key: Spelled, f: Form): Spelled[][] {
  const { ii, v, i } = twoFiveOne(key);
  return [SHAPE[f].m7.map((d) => up(ii, d)), SHAPE[f].dom.map((d) => up(v, d)), SHAPE[f].maj7.map((d) => up(i, d))];
}
/** A chord symbol's A form: m9 and maj9 take 3 5 7 9, a 13 takes 7 9 3 13. */
function aFormOf(sym: string): { root: Spelled; ns: Spelled[]; degs: string[] } {
  const m = /^([A-G][♯♭]?)(m9|maj9|13)$/.exec(sym)!;
  const root = sp(m[1]);
  const degs = m[2] === "m9" ? SHAPE.A.m7 : m[2] === "maj9" ? SHAPE.A.maj7 : SHAPE.A.dom;
  return { root, ns: degs.map((d) => up(root, d)), degs };
}
/** Left hand in the register the sheet names, the C below middle C to the G above it. */
const leftHand = (ns: Spelled[]) => stackUp(ns, 48);
/** The keys page 1 gives the A form and page 2 the B form. */
const A_KEYS = ["C", "F", "B♭", "E♭", "G", "D"];
const B_KEYS = ["A", "E", "B", "F♯", "D♭", "A♭"];

function rowWhy(rows: Spelled[][], syms: string[], roots: Spelled[], f: Form) {
  return (g: Given) => {
    if (g.kind !== "notes" || g.notes.length !== 12) return "";
    const k = rows.findIndex((r, i) => !r.every((n, j) => sameNote(n, g.notes[i * 4 + j])));
    if (k < 0) return "";
    const words = [SHAPE[f].m7, SHAPE[f].dom, SHAPE[f].maj7][k].map((d) => d.replace("♭", "")).join(" ");
    if (g.notes.slice(k * 4, k * 4 + 4).some((n) => sameNote(n, roots[k]))) return `${syms[k]} has no root in this hand: the bass has it. Its ${f} form is ${words}.`;
    return `${syms[k]}, ${f} form: ${words}, bottom to top.`;
  };
}

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "form": {
      // Exercises 1 and 2, skills 1 and 2: the ii V I in one form.
      const f = a as Form;
      const key = sp(b);
      const { syms, ii, v } = twoFiveOne(key);
      const rows = forms(key, f);
      return {
        prompt: `${noteName(key)}, ${f} form: ${syms.join(", ")}. Four notes each, bottom to top, no root.`,
        help: f === "A" ? "3 5 7 9 on the ii and the I; 7 9 3 13 on the V7." : "7 9 3 5 on the ii and the I; 3 13 7 9 on the V7.",
        answer: { kind: "notes", notes: rows.flat(), labels: syms.flatMap((s) => [s, "", "", ""]), cols: 4 },
        why: rowWhy(rows, syms, [ii, v, key], f),
        label: `${f} form in ${noteName(key)}`,
        answerText: rows.map((r, i) => `${syms[i]} ${said(r)}`).join("; "),
        sound: rows.flatMap(leftHand),
      };
    }
    case "falls": {
      // Exercise 3: from the ii to the V7 one note falls a half step.
      const ii = sp(a);
      const key = spellAbove(ii, 6, 10);
      const { v, colors } = twoFiveOne(key);
      const from = up(ii, "♭7");
      const to = up(v, "3");
      return {
        prompt: `${colors[0]} to ${colors[1]}, A form: which note falls, and to what?`,
        answer: { kind: "notes", notes: [from, to], labels: ["falls", "to"] },
        why: () => `Only one note moves: the ii's 7th slides down a half step into the V7's 3rd, and the other three hold.`,
        label: `${colors[0]} to ${colors[1]}`,
        answerText: `${noteName(from)} falls to ${noteName(to)}`,
        sound: [...leftHand(forms(key, "A")[0]), ...leftHand(forms(key, "A")[1])],
      };
    }
    case "sym": {
      // Exercise 4, skill 3: the A form from a symbol.
      const { root, ns, degs } = aFormOf(a);
      return {
        prompt: `${a}: its A form, bottom to top.`,
        help: a.endsWith("13") ? "A dominant: 7 9 3 13." : "3 5 7 9.",
        answer: { kind: "notes", notes: ns, labels: degs },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length === 4 && a.endsWith("13") && sameNote(g.notes[3], up(root, "5"))) return `On a dominant the A form puts the 13th, ${noteName(up(root, "13"))}, where the 5th would be.`;
          if (g.kind === "notes" && g.notes.length === 4 && sameNote(g.notes[0], root)) return `No root: the left hand starts on the ${a.endsWith("13") ? "7th" : "3rd"}.`;
          return `${a}: ${degs.map((d) => d.replace("♭", "")).join(" ")} above ${noteName(root)}.`;
        },
        label: `A form of ${a}`,
        answerText: said(ns),
        sound: [stackUp([root], 36)[0], ...leftHand(ns)],
      };
    }
    case "which": {
      // Page 2, skill 4: which form keeps the hand in the middle.
      const key = sp(a);
      const f: Form = A_KEYS.includes(a) ? "A" : "B";
      return {
        prompt: `The ii V I in ${noteName(key)}: which form keeps the hand between the low C and the high G?`,
        help: `Its ii is ${twoFiveOne(key).syms[0]}.`,
        answer: { kind: "choice", options: ["A form", "B form"], right: [`${f} form`], cols: 2 },
        why: () => `Roughly: A form when the ii's root is C to F, B form from F♯ to B. Page 1 lists ${A_KEYS.join(", ")}; page 2 lists ${B_KEYS.join(", ")}.`,
        label: `Which form in ${noteName(key)}`,
      };
    }
    case "hear": {
      // Skill 7: maj7, m7 or 7.
      const root = sp(b);
      const degs = a === "maj7" ? ["1", "3", "5", "7"] : a === "m7" ? ["1", "♭3", "5", "♭7"] : ["1", "3", "5", "♭7"];
      const ns = degs.map((d) => up(root, d));
      return {
        prompt: "maj7, m7 or 7?",
        help: "The maj7 is bright with a bite at the top, the m7 soft and dark, the 7 restless.",
        show: { play: { chords: [stackUp(ns, 52)], stagger: 1 } },
        answer: { kind: "choice", options: ["maj7", "m7", "7"], right: [a], cols: 3 },
        why: () => `It was ${noteName(root)}${a}: ${said(ns)}.`,
        label: `Hear it (${noteName(root)}${a})`,
        answerText: a,
      };
    }
    case "comp": {
      // Page 3, skill 6: the first comping rhythm.
      const tokens = ["1", "and of 1", "2", "and of 2", "3", "and of 3", "4", "and of 4"];
      return {
        prompt: "The first comping rhythm over each chord: on which beats does the chord sound?",
        help: "Two places in the bar; the rest is silence.",
        answer: { kind: "seq", tokens, right: ["1", "and of 2"], labels: ["first", "second"] },
        why: () => "Once on the downbeat, once just before beat 3; then rest and let the soloist play.",
        label: "The first comping rhythm",
        answerText: "1 and the and of 2",
      };
    }
    case "habit": {
      // Page 3's five habits.
      const HABITS: Record<string, string> = {
        Listen: "Play in the space the soloist leaves.",
        Less: "Basie played when the horns did not.",
        Rhythm: "A chord on 1 and the and of 2, then rest.",
        Voicings: "Under a busy soloist, just the 3rd and 7th.",
        Responding: "Answer the soloist, but leave a phrase that is going somewhere alone.",
      };
      return {
        prompt: `"${HABITS[a]}" Which habit is it?`,
        answer: { kind: "choice", options: Object.keys(HABITS), right: [a], cols: 2 },
        why: () => `Page 3's table: ${a}.`,
        label: `Comping habit: ${a}`,
      };
    }
    case "minor": {
      // X2: the minor ii V i rootless: ø takes ♭3 ♭5 ♭7 1, 7alt takes 3 ♭13 ♭7 ♯9, m6 takes ♭3 5 6 9.
      const key = sp(a);
      const ii = spellAbove(key, 1, 2);
      const v = spellAbove(key, 4, 7);
      const rows = [
        ["♭3", "♭5", "♭7", "1"].map((d) => up(ii, d)),
        ["3", "♭13", "♭7", "♭10"].map((d) => up(v, d)),
        ["♭3", "5", "6", "9"].map((d) => up(key, d)),
      ];
      const syms = [`${noteName(ii)}ø`, `${noteName(v)}7alt`, `${noteName(key)}m6`];
      return {
        prompt: `${noteName(key)} minor, rootless: ${syms.join(", ")}. Four notes each, bottom to top.`,
        help: "Like Dø F A♭ C D, G7alt B E♭ F B♭, Cm6 E♭ G A D. The sharp 9 may take either name.",
        answer: { kind: "notes", notes: rows.flat(), labels: syms.flatMap((s) => [s, "", "", ""]), cols: 4, anyName: true },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 12) return "";
          const k = rows.findIndex((r, i) => !r.every((n, j) => sameNote(n, g.notes[i * 4 + j])));
          const recipe = ["flat 3, flat 5, flat 7, root", "3, flat 13, flat 7, sharp 9", "flat 3, 5, 6, 9"][Math.max(k, 0)];
          return `${syms[Math.max(k, 0)]}: ${recipe}, as in C minor on page 2.`;
        },
        label: `Minor ii V i in ${noteName(key)} minor`,
        answerText: rows.map((r, i) => `${syms[i]} ${said(r)}`).join("; "),
        sound: rows.flatMap(leftHand),
      };
    }
  }
  throw new Error(`TE3: unknown item ${id}`);
}

const ALL_KEYS = [...A_KEYS, ...B_KEYS];
const SYM_POOL = ALL_KEYS.flatMap((k) => twoFiveOne(sp(k)).colors);
const HEAR_A = ["maj7:C", "m7:D", "7:G", "m7:A", "maj7:F", "7:B♭"];
const HEAR_B = ["7:F", "maj7:G", "m7:E", "7:D", "m7:C", "maj7:B♭"];

export const TE3: Chapter = {
  id: "te3",
  code: "TE3",
  title: "The Jazz Left Hand",
  pages: "book pages 175 to 181",
  steps: [
    {
      name: "The pages: two forms and comping",
      blurb: "The A form in six keys, the B form in the other six, which form where, and the first comping rhythm.",
      sheet: ["form:A:C", "form:B:C", ...["F", "A", "E♭", "B"].map((k) => `which:${k}`), "comp", ...["Listen", "Less", "Voicings"].map((h) => `habit:${h}`)],
      pool: [...ALL_KEYS.flatMap((k) => [`form:A:${k}`, `form:B:${k}`, `which:${k}`]), "comp", ...["Listen", "Less", "Rhythm", "Voicings", "Responding"].map((h) => `habit:${h}`)],
      perRound: 8,
    },
    {
      name: "1 The A form",
      blurb: "The ii V I in F, B♭, E♭, G and D.",
      sheet: ["F", "B♭", "E♭", "G", "D"].map((k) => `form:A:${k}`),
      pool: ALL_KEYS.map((k) => `form:A:${k}`),
      perRound: 5,
    },
    {
      name: "2 The B form",
      blurb: "The ii V I in A, E, B and F♯.",
      sheet: ["A", "E", "B", "F♯"].map((k) => `form:B:${k}`),
      pool: ALL_KEYS.map((k) => `form:B:${k}`),
      perRound: 4,
    },
    {
      name: "3 The note that moves",
      blurb: "From the ii to the V7, A form: the note that falls.",
      sheet: ["D", "G", "A", "C"].map((r) => `falls:${r}`),
      pool: ALL_KEYS.map((k) => `falls:${noteName(spellAbove(sp(k), 1, 2))}`),
      perRound: 6,
    },
    {
      name: "4 From the symbol",
      blurb: "Six chords: the A form of each.",
      sheet: ["Am9", "D13", "E♭maj9", "Fm9", "B♭13", "Gmaj9"].map((s) => `sym:${s}`),
      pool: [...new Set(SYM_POOL)].map((s) => `sym:${s}`),
      perRound: 8,
    },
    {
      name: "5 The forms and the ear",
      blurb: "Written here, played in the lesson: both forms in C, F and G; then maj7, m7 or 7 by ear.",
      sheet: ["form:A:C", "form:B:F", "form:A:G", ...HEAR_A.slice(0, 4).map((h) => `hear:${h}`)],
      pool: [...["C", "F", "G"].flatMap((k) => [`form:A:${k}`, `form:B:${k}`]), ...ALL_KEYS.flatMap((k) => ["maj7", "m7", "7"].map((q) => `hear:${q}:${k}`))],
      perRound: 8,
    },
    {
      name: "X2 The minor ii V i, rootless",
      blurb: "Extra credit: A minor, G minor and F minor.",
      sheet: ["A", "G", "F"].map((k) => `minor:${k}`),
      pool: ["C", "A", "G", "F", "D", "E"].map((k) => `minor:${k}`),
      perRound: 3,
    },
  ],
  skills: {
    A: [
      ...["C", "F", "G"].map((k) => `form:A:${k}`),
      ...["C", "F", "G"].map((k) => `form:B:${k}`),
      ...["Am9", "D13", "E♭maj9", "Fm9", "B♭13", "Gmaj9"].map((s) => `sym:${s}`),
      ...["E♭", "D♭", "A", "G"].map((k) => `which:${k}`),
      "comp",
      ...HEAR_A.map((h) => `hear:${h}`),
    ],
    B: [
      ...["G", "C", "F"].map((k) => `form:A:${k}`),
      ...["C", "F", "G"].map((k) => `form:B:${k}`),
      ...["Em9", "A13", "A♭maj9", "Cm9", "F13", "Dmaj9"].map((s) => `sym:${s}`),
      ...["F", "A♭", "E", "D"].map((k) => `which:${k}`),
      "comp",
      ...HEAR_B.map((h) => `hear:${h}`),
    ],
  },
  atLesson:
    "Skills 1 and 2 are played in time with the left hand alone; here you write the forms. Skill 4 (round the circle), skill 5 (a melody over the forms) and skill 6 (comping under a recording) are played and judged at the piano. Exercise 5 and Extra Credit X1, X3 and X4 are played in the lesson.",
  item,
};
