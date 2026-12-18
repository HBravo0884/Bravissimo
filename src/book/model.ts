import type { StaffSpec } from "../games/flash";
import type { KeyMark } from "../components/Piano";
import type { ItemStat } from "../games/types";
import { pickItem, type Rng } from "../games/scoring";
import { keyNames, mod12, noteName, parseNote, pc, sameNote, type Spelled } from "../music/triads";

/**
 * The theory book's chapters as checked games. Each chapter gives its sheet's
 * exercises (the sheet's own items, in order, and pools of new ones) and its
 * Skills Check (set A and set B), as item ids; `item(id)` turns an id into the
 * question, what to show, the answer and what a miss usually means.
 */

export type Answer =
  /** Write notes: one slot each. anyName takes either name of a key; anyOrder takes them in any order; cols sets the slots in rows. */
  | { kind: "notes"; notes: Spelled[]; labels?: string[]; anyName?: boolean; anyOrder?: boolean; cols?: number }
  /** A count or a number: buttons from `from` to `to`. */
  | { kind: "number"; n: number; from?: number; to: number }
  /** One choice from a list; any of `right` is right. */
  | { kind: "choice"; options: string[]; right: string[]; cols?: 2 | 3 }
  /** A row of slots filled from a few tokens (finger numbers, the walk's 2s and 1s). */
  | { kind: "seq"; tokens: string[]; right: string[]; labels?: string[] }
  /** Tap one key: one of these exact keys, or any key of these pitch classes. */
  | { kind: "key"; midis?: number[]; pcs?: number[] };

export interface Show {
  keys?: { start: number; octaves?: number; closeTop?: boolean; marks?: Record<number, KeyMark>; dots?: number[]; labels?: boolean };
  staff?: StaffSpec;
  /** A sound with a Play button, played once when the item opens: notes one after another, or chords one after another. */
  play?: { midis?: number[]; chords?: number[][]; stagger?: number };
}

export type Given =
  | { kind: "notes"; notes: Spelled[] }
  | { kind: "number"; n: number }
  | { kind: "choice"; value: string }
  | { kind: "seq"; values: string[] }
  | { kind: "key"; midi: number };

export interface BookItem {
  prompt: string;
  help?: string;
  show?: Show;
  answer: Answer;
  /** What a wrong answer usually means, in the sheet's words. Empty when nothing specific fits. */
  why?: (given: Given) => string;
  /** Short name for "Look at these again". */
  label: string;
  /** What "It's ..." says after the second miss; derived from the answer when absent. */
  answerText?: string;
  /** The sound of the right answer, played when it is right or shown. */
  sound?: number[];
}

export interface BookStep {
  name: string;
  blurb: string;
  /** The sheet's own items, in order. */
  sheet: string[];
  /** New items of the same kind, drawn for "New ones". */
  pool?: string[];
  perRound?: number;
}

export interface Chapter {
  id: string;
  code: string;
  title: string;
  pages: string;
  steps: BookStep[];
  skills: { A: string[]; B: string[] };
  /** The skills only the lesson can check: played, sung or judged by ear at the piano. */
  atLesson: string;
  item: (id: string) => BookItem;
}

export interface Verdict {
  ok: boolean;
  why: string;
}

/* --------------------------------- checking -------------------------------- */

const pcsOf = (notes: Spelled[]) => notes.map(pc);
const sortedEq = (a: number[], b: number[]) => a.length === b.length && [...a].sort((x, y) => x - y).every((x, i) => x === [...b].sort((p, q) => p - q)[i]);

export function check(item: BookItem, given: Given): Verdict {
  const a = item.answer;
  let ok = false;
  let generic = "";
  if (a.kind === "notes" && given.kind === "notes") {
    const g = given.notes;
    if (g.length === a.notes.length) {
      if (a.anyOrder) {
        ok = a.anyName ? sortedEq(pcsOf(g), pcsOf(a.notes)) : a.notes.every((n) => g.some((x) => sameNote(x, n))) && g.every((x) => a.notes.some((n) => sameNote(x, n)));
      } else ok = g.every((x, i) => (a.anyName ? pc(x) === pc(a.notes[i]) : sameNote(x, a.notes[i])));
    }
    if (!ok && g.length === a.notes.length && (a.anyOrder ? sortedEq(pcsOf(g), pcsOf(a.notes)) : g.every((x, i) => pc(x) === pc(a.notes[i]))))
      generic = "Right keys, wrong names. Every letter once, in order.";
  } else if (a.kind === "number" && given.kind === "number") ok = given.n === a.n;
  else if (a.kind === "choice" && given.kind === "choice") ok = a.right.includes(given.value);
  else if (a.kind === "seq" && given.kind === "seq") ok = given.values.length === a.right.length && given.values.every((v, i) => v === a.right[i]);
  else if (a.kind === "key" && given.kind === "key") ok = (a.midis ?? []).includes(given.midi) || (a.pcs ?? []).includes(mod12(given.midi));
  if (ok) return { ok: true, why: "" };
  return { ok: false, why: item.why?.(given) || generic };
}

/** Both names of a key, the plain one first: "F♯ or G♭". */
export function eitherName(n: Spelled): string {
  const names = keyNames(pc(n) + 60).map(noteName);
  return names.length > 1 ? `${names[0]} or ${names[1]}` : names[0];
}

export function answerText(item: BookItem): string {
  if (item.answerText) return item.answerText;
  const a = item.answer;
  switch (a.kind) {
    case "notes":
      return a.notes.map((n) => (a.anyName ? eitherName(n) : noteName(n))).join(a.anyName && a.notes.length > 1 ? ", " : " ");
    case "number":
      return String(a.n);
    case "choice":
      return a.right[0];
    case "seq":
      return a.right.join(" ");
    case "key":
      return a.midis?.length ? keyNames(a.midis[0]).map(noteName)[0] : keyNames(60 + (a.pcs?.[0] ?? 0)).map(noteName)[0];
  }
}

/* ---------------------------------- rounds --------------------------------- */

export const WHOLE_PAGE = "The whole page";
export const SKILLS_A = "Skills Check, set A";
export const SKILLS_B = "Skills Check, set B";

/** Steps as the start screen lists them: each exercise, the whole page, then the Skills Check sets. */
export function chapterStages(ch: Chapter): { name: string; blurb: string }[] {
  return [
    ...ch.steps.map((s) => ({ name: s.name, blurb: s.blurb })),
    { name: WHOLE_PAGE, blurb: "Every exercise above, in the sheet's order." },
    { name: SKILLS_A, blurb: "The Skills Check the way the lesson gives it, the first time." },
    { name: SKILLS_B, blurb: "The retest set: different questions for the same skills." },
  ];
}

export const BOOK_VARIANTS = [
  { id: "sheet", label: "The sheet's own" },
  { id: "new", label: "New ones" },
];

export function roundItems(ch: Chapter, stage: number, variant: string, history: Record<string, ItemStat>, rng: Rng = Math.random): string[] {
  const n = ch.steps.length;
  if (stage === n + 1) return ch.skills.A;
  if (stage === n + 2) return ch.skills.B;
  const steps = stage === n ? ch.steps : [ch.steps[stage] ?? ch.steps[0]];
  if (variant !== "new") return steps.flatMap((s) => s.sheet);
  const out: string[] = [];
  const whole = steps.length > 1;
  for (const s of steps) {
    const pool = s.pool?.length ? s.pool : s.sheet;
    const want = Math.min(whole ? 2 : (s.perRound ?? 8), pool.length);
    const mine: string[] = [];
    while (mine.length < want) {
      const left = pool.filter((x) => !mine.includes(x));
      mine.push(pickItem(left, history, mine.slice(-3), rng));
    }
    out.push(...mine);
  }
  return out;
}

/* --------------------------------- helpers --------------------------------- */

export const N = parseNote;
export const notes = (s: string): Spelled[] => s.trim().split(/\s+/).map(parseNote);
