import {
  chordName,
  COUNTS,
  hasDoubleAccidental,
  keysBetween,
  MOVES,
  namesOf,
  neighbour,
  noteName,
  parseNote,
  pc,
  qualityOf,
  QUALITY_NAME,
  sameNote,
  triad,
  type Move,
  type Quality,
  type Spelled,
} from "../music/triads";
import { addStat, pickItem, type Rng } from "./scoring";
import type { ItemStat } from "./types";

/**
 * The theory book's Major and Minor Triads sheet as a game: its exercises as
 * printed ("The sheet's own"), or new ones of the same kind each round, checked
 * the way the sheet teaches (every other letter; keys in between, black keys too).
 * Every hint line comes from the sheet's own wording.
 */

export type TriadKind = "build" | "count" | "colour" | "which" | "spell" | "move";

export type TriadItem =
  | { kind: "build" | "colour" | "which" | "spell"; id: string; root: Spelled; q: Quality }
  | { kind: "count"; id: string; a: Spelled; b: Spelled }
  | { kind: "move"; id: string; root: Spelled; move: Move };

export const TRIAD_STAGES: { name: string; blurb: string; kinds: TriadKind[] }[] = [
  { name: "Build it in letters", blurb: "Write the 1, the 3 and the 5. A sharp or flat counts: write it.", kinds: ["build"] },
  { name: "Count the keys in between", blurb: "Two notes: how many keys sit between them? Black keys count too.", kinds: ["count"] },
  { name: "Colour it on the keys", blurb: "Root in green, the 3 and the 5 in red.", kinds: ["colour"] },
  { name: "Which one is it?", blurb: "Count the keys in between, then pick major, minor, diminished or augmented.", kinds: ["which"] },
  { name: "Every other letter", blurb: "Extra credit X1: spell triads on black-key roots, one letter skipped each time.", kinds: ["spell"] },
  { name: "Move one note", blurb: "Extra credit X2: move one note of a major chord and name the new chord.", kinds: ["move"] },
  { name: "The whole page", blurb: "All of the above, mixed.", kinds: ["build", "count", "colour", "which", "spell", "move"] },
];

export const TRIAD_VARIANTS = [
  { id: "sheet", label: "The sheet's own" },
  { id: "new", label: "New ones" },
];

/** New ones per round for one exercise, and for the whole page. */
export const NEW_PER_ROUND = 8;
export const NEW_PER_ROUND_ALL = 12;

/* --------------------------------- item ids --------------------------------- */

/** An item before it has its id. */
export type TriadSpec = TriadItem extends infer T ? (T extends TriadItem ? Omit<T, "id"> : never) : never;

const ascii = (n: Spelled) => n.letter + (n.acc > 0 ? "#".repeat(n.acc) : "b".repeat(-n.acc));

export function itemId(item: TriadSpec): string {
  if (item.kind === "count") return `count:${ascii(item.a)}:${ascii(item.b)}`;
  if (item.kind === "move") return `move:${ascii(item.root)}:${item.move}`;
  return `${item.kind}:${ascii(item.root)}:${item.q}`;
}

export function parseItem(id: string): TriadItem {
  const [kind, x, y] = id.split(":");
  if (kind === "count") return { kind, id, a: parseNote(x), b: parseNote(y) };
  if (kind === "move") return { kind, id, root: parseNote(x), move: y as Move };
  return { kind: kind as "build" | "colour" | "which" | "spell", id, root: parseNote(x), q: y as Quality };
}

const N = (s: string) => parseNote(s);
const mk = (item: TriadSpec) => itemId(item);

/* ------------------------------ the sheet's own ------------------------------ */

/** The exercises exactly as the sheet prints them, in order. */
export const SHEET_ITEMS: Record<TriadKind, string[]> = {
  build: ["D", "E", "F", "G", "A"].flatMap((r) => (["maj", "min"] as Quality[]).map((q) => mk({ kind: "build", root: N(r), q }))),
  count: [
    ["C", "E"],
    ["E", "G"],
    ["D", "F"],
    ["F", "A"],
    ["G", "B"],
    ["A", "C"],
  ].map(([a, b]) => mk({ kind: "count", a: N(a), b: N(b) })),
  colour: (["maj", "min"] as Quality[]).map((q) => mk({ kind: "colour", root: N("D"), q })),
  which: (
    [
      ["D", "min"],
      ["G", "maj"],
      ["E", "min"],
      ["C", "dim"],
      ["C", "aug"],
      ["A", "min"],
    ] as [string, Quality][]
  ).map(([r, q]) => mk({ kind: "which", root: N(r), q })),
  spell: (
    [
      ["Db", "maj"],
      ["Eb", "min"],
      ["F#", "min"],
      ["Ab", "maj"],
    ] as [string, Quality][]
  ).map(([r, q]) => mk({ kind: "spell", root: N(r), q })),
  move: MOVES.map((m) => mk({ kind: "move", root: N("G"), move: m })),
};

/* -------------------------------- new ones -------------------------------- */

const WHITE = ["C", "D", "E", "F", "G", "A", "B"];
const BLACK_ROOTS = ["C#", "Db", "D#", "Eb", "F#", "Gb", "G#", "Ab", "A#", "Bb"];
const MAJ_MIN: Quality[] = ["maj", "min"];
const clean = (root: string, q: Quality) => !hasDoubleAccidental(triad(N(root), q));

export const NEW_POOLS: Record<TriadKind, string[]> = {
  build: WHITE.flatMap((r) => MAJ_MIN.map((q) => mk({ kind: "build", root: N(r), q }))),
  count: WHITE.flatMap((r) => MAJ_MIN.map((q) => mk({ kind: "count", a: N(r), b: triad(N(r), q)[1] }))),
  colour: WHITE.flatMap((r) => MAJ_MIN.map((q) => mk({ kind: "colour", root: N(r), q }))),
  which: WHITE.flatMap((r) => (["maj", "min", "dim", "aug"] as Quality[]).filter((q) => clean(r, q)).map((q) => mk({ kind: "which", root: N(r), q }))),
  spell: BLACK_ROOTS.flatMap((r) => MAJ_MIN.filter((q) => clean(r, q)).map((q) => mk({ kind: "spell", root: N(r), q }))),
  move: ["C", "D", "E", "F", "G", "A", "Bb", "Eb"].flatMap((r) =>
    MOVES.filter((m) => !hasDoubleAccidental(neighbour(N(r), m).notes)).map((m) => mk({ kind: "move", root: N(r), move: m })),
  ),
};

/**
 * The round's items. The sheet's own come in the sheet's order. New ones never
 * repeat within a round and lean toward what this student has not seen or missed
 * (the same weighting the other games use).
 */
export function roundItems(stage: number, variant: string, history: Record<string, ItemStat>, rng: Rng = Math.random): string[] {
  const kinds = TRIAD_STAGES[stage]?.kinds ?? ["build"];
  if (variant === "sheet") return kinds.flatMap((k) => SHEET_ITEMS[k]);
  const pool = kinds.flatMap((k) => NEW_POOLS[k]);
  const count = Math.min(pool.length, kinds.length > 1 ? NEW_PER_ROUND_ALL : NEW_PER_ROUND);
  const out: string[] = [];
  let stats = history;
  while (out.length < count) {
    const left = pool.filter((x) => !out.includes(x));
    const next = pickItem(left, stats, out, rng);
    out.push(next);
    // Seen in this round now: weigh it like an item already asked.
    stats = addStat(stats, next, true, 0);
  }
  return out;
}

/* --------------------------------- wording --------------------------------- */

const STEP = (n: Spelled, m: Move) => (m === "5up" ? "up" : "down") + ` to ${noteName(n)}`;
const C_EXAMPLE: Record<Move, string> = { "3down": "E down to E♭", "5up": "G up to A", "1down": "C down to B" };
const WHICH_NOTE: Record<Move, string> = { "3down": "the 3", "5up": "the 5", "1down": "the root" };

export function prompt(item: TriadItem): { title: string; help?: string } {
  switch (item.kind) {
    case "build":
      return { title: `${chordName(item.root, item.q)}: write the 1, the 3 and the 5.`, help: "Done for you: C major is C E G, C minor is C E♭ G." };
    case "spell":
      return { title: `${chordName(item.root, item.q)}: write it, every other letter.`, help: "D major is D F♯ A, never D G♭ A." };
    case "count":
      return { title: `${noteName(item.a)} to ${noteName(item.b)}: how many keys in between?`, help: "Black keys count too." };
    case "colour":
      return { title: `${chordName(item.root, item.q)}: root in green, the 3 and the 5 in red.` };
    case "which":
      return { title: `${namesOf(triad(item.root, item.q))}: which one is it?`, help: "Count the keys in between first." };
    case "move": {
      const major = triad(item.root, "maj");
      return {
        title: `From ${noteName(item.root)} major (${namesOf(major)}), move ${WHICH_NOTE[item.move]} the way C major did: ${C_EXAMPLE[item.move]}. Which chord do you get?`,
        help: "Each move keeps two notes.",
      };
    }
  }
}

/** The right answer, as words, for the reveal after a second miss. */
export function answerText(item: TriadItem): string {
  switch (item.kind) {
    case "build":
    case "spell":
      return namesOf(triad(item.root, item.q));
    case "count":
      return String(keysBetween(item.a, item.b));
    case "colour": {
      const [r, t, f] = triad(item.root, item.q);
      return `${noteName(r)} green; ${noteName(t)} and ${noteName(f)} red`;
    }
    case "which":
      return QUALITY_NAME[item.q];
    case "move": {
      const n = neighbour(item.root, item.move);
      return `${noteName(n.from)} ${STEP(n.to, item.move)}: ${namesOf(n.notes)} is ${chordName(n.root, n.quality)}`;
    }
  }
}

/** Short label for summaries and the teacher's "look again" list. */
export function triadItemLabel(id: string): string {
  try {
    const item = parseItem(id);
    if (item.kind === "count") return `${noteName(item.a)} to ${noteName(item.b)}`;
    if (item.kind === "move") return `${noteName(item.root)} major, move ${WHICH_NOTE[item.move]}`;
    if (item.kind === "which") return namesOf(triad(item.root, item.q));
    return chordName(item.root, item.q) + (item.kind === "colour" ? " on the keys" : "");
  } catch {
    return id;
  }
}

/* --------------------------------- checking --------------------------------- */

export type TriadAnswer =
  | { kind: "notes"; notes: Spelled[] }
  | { kind: "number"; n: number }
  | { kind: "keys"; green: number[]; red: number[] }
  | { kind: "quality"; q: Quality }
  | { kind: "chord"; root: Spelled; q: Quality };

export interface Verdict {
  ok: boolean;
  /** What this kind of miss usually means, in the sheet's words. Empty when right. */
  why: string;
}

const RIGHT: Verdict = { ok: true, why: "" };
const miss = (why: string): Verdict => ({ ok: false, why });

const LETTERS_RULE = "A triad skips a letter each time: C E G, D F A.";
const RECIPE: Record<Quality, string> = {
  maj: "Major is 3 then 2 keys in between.",
  min: "Minor flips it, 2 then 3, which drags the middle note down a half step.",
  dim: "Diminished is 2 then 2: everything squeezed.",
  aug: "Augmented is 3 then 3: everything stretched.",
};
const TABLE = "Count the keys in between: major 3 then 2, minor 2 then 3, diminished 2 then 2, augmented 3 then 3.";

function checkNotes(root: Spelled, q: Quality, given: Spelled[]): Verdict {
  const want = triad(root, q);
  if (given.length !== 3) return miss("Write three notes: the 1, the 3 and the 5.");
  if (given.every((g, i) => sameNote(g, want[i]))) return RIGHT;
  if (given.every((g, i) => pc(g) === pc(want[i]))) return miss(`Right keys, wrong letter names. ${LETTERS_RULE}`);
  const wantPcs = want.map(pc).sort();
  const givenPcs = given.map(pc).sort();
  if (wantPcs.every((p, i) => p === givenPcs[i]) && given.every((g) => want.some((w) => sameNote(w, g))))
    return miss("The right notes, in another order. Write the root first, then the 3, then the 5.");
  if (!given.every((g, i) => g.letter === want[i].letter)) return miss(LETTERS_RULE);
  if (given.every((g) => g.acc === 0) && want.some((w) => w.acc !== 0)) return miss("A sharp or flat counts: write it. Count the keys in between; black keys count too.");
  const got = qualityOf(given);
  if (got && got !== q && sameNote(given[0], want[0])) return miss(`That is ${chordName(given[0], got)}. ${RECIPE[q]}`);
  const [a, b] = COUNTS[q];
  return miss(`Count the keys in between: ${QUALITY_NAME[q]} is ${a} then ${b}. Black keys count too.`);
}

export function check(item: TriadItem, answer: TriadAnswer): Verdict {
  switch (item.kind) {
    case "build":
    case "spell":
      return answer.kind === "notes" ? checkNotes(item.root, item.q, answer.notes) : miss("");
    case "count": {
      if (answer.kind !== "number") return miss("");
      const want = keysBetween(item.a, item.b);
      if (answer.n === want) return RIGHT;
      if (answer.n === want + 1) return miss("Count only the keys in between, not the key you land on. Black keys count too.");
      return miss("Count the keys in between, one by one. Black keys count too.");
    }
    case "colour":
      return answer.kind === "keys" ? checkKeys(item.root, item.q, answer.green, answer.red) : miss("");
    case "which": {
      if (answer.kind !== "quality") return miss("");
      if (answer.q === item.q) return RIGHT;
      const pair = [answer.q, item.q].sort().join();
      if (pair === "aug,dim") return miss("Diminished and augmented swapped: diminished is 2 then 2, everything squeezed; augmented is 3 then 3, everything stretched.");
      return miss(TABLE);
    }
    case "move": {
      if (answer.kind !== "chord") return miss("");
      const n = neighbour(item.root, item.move);
      if (sameNote(answer.root, n.root) && answer.q === n.quality) return RIGHT;
      if (pc(answer.root) === pc(n.root) && answer.q === n.quality) return miss(`Right keys, wrong letter name. ${LETTERS_RULE}`);
      const before = triad(item.root, "maj");
      const after = triad(answer.root, answer.q);
      const kept = after.filter((x) => before.some((y) => pc(y) === pc(x))).length;
      if (kept < 2) return miss("Each move keeps two notes: only one moves. Stack the three notes every other letter; the bottom one names the chord.");
      if (sameNote(answer.root, n.root)) return miss(`Count the keys in between: ${RECIPE[n.quality]}`);
      return miss("Stack the three notes every other letter: the bottom one is the root, and it names the chord.");
    }
  }
}

function checkKeys(root: Spelled, q: Quality, green: number[], red: number[]): Verdict {
  const [r, t, f] = triad(root, q).map(pc);
  const pcs = (xs: number[]) => xs.map((m) => ((m % 12) + 12) % 12);
  const g = pcs(green);
  const rd = pcs(red);
  if (green.length === 1 && g[0] === r && red.length === 2 && rd.includes(t) && rd.includes(f) && red.every((m) => m > green[0])) return RIGHT;
  if (green.length === 0 && red.length === 0) return miss("Root in green, the 3 and the 5 in red.");
  if (green.length !== 1) return miss("One key in green: the root. The 3 and the 5 in red.");
  if (g[0] !== r) return rd.includes(r) ? miss("The colours are swapped: root in green, the 3 and the 5 in red.") : miss(`The root is ${noteName(root)}: it goes in green.`);
  if (red.length !== 2) return miss("Two keys in red: the 3 and the 5.");
  if (red.some((m) => m < green[0])) return miss("The 3 and the 5 go up from the root.");
  const otherThird = (r + (q === "maj" ? 3 : 4)) % 12;
  if ((q === "maj" || q === "min") && rd.includes(otherThird)) {
    return q === "maj"
      ? miss("Start on the root. Count 3 keys in between, land: that is your 3. Count 2 more, land: your 5.")
      : miss("Minor flips it, 2 then 3, which drags the middle note down a half step.");
  }
  const [a, b] = COUNTS[q];
  return miss(`Count from the root: ${a} keys in between to the 3, then ${b} more to the 5.`);
}
