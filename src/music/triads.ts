import { LETTERS, type Letter } from "./pitch";

/**
 * Triads the way the theory book's Major and Minor Triads sheet builds them:
 * every other letter (C E G, D F A), and distances counted as the keys in
 * between, black keys too (C to E is 3, E to G is 2).
 */

export type Quality = "maj" | "min" | "dim" | "aug";

/** A spelled note with no octave: a letter and its sharps (+) or flats (-). */
export interface Spelled {
  letter: Letter;
  acc: number;
}

export const QUALITIES: Quality[] = ["maj", "min", "dim", "aug"];

export const QUALITY_NAME: Record<Quality, string> = {
  maj: "major",
  min: "minor",
  dim: "diminished",
  aug: "augmented",
};

/** Semitones from the root to the 3 and to the 5. */
const SHAPE: Record<Quality, [number, number]> = {
  maj: [4, 7],
  min: [3, 7],
  dim: [3, 6],
  aug: [4, 8],
};

/** The sheet's counts: keys in between root to 3, then 3 to 5. */
export const COUNTS: Record<Quality, [number, number]> = {
  maj: [3, 2],
  min: [2, 3],
  dim: [2, 2],
  aug: [3, 3],
};

const NATURAL = [0, 2, 4, 5, 7, 9, 11];

export const mod12 = (n: number) => ((n % 12) + 12) % 12;

export function pc(n: Spelled): number {
  return mod12(NATURAL[LETTERS.indexOf(n.letter)] + n.acc);
}

export function sameNote(a: Spelled, b: Spelled): boolean {
  return a.letter === b.letter && a.acc === b.acc;
}

export function noteName(n: Spelled): string {
  return n.letter + (n.acc > 0 ? "♯".repeat(n.acc) : "♭".repeat(-n.acc));
}

export function namesOf(notes: Spelled[]): string {
  return notes.map(noteName).join(" ");
}

/**
 * The names a piano key can take with at most one sharp or flat: the plain
 * letter first, then the sharp, then the flat. C♯ key: C♯, D♭. E key: E, F♭.
 */
export function keyNames(midi: number): Spelled[] {
  const out: Spelled[] = [];
  for (const acc of [0, 1, -1])
    for (const letter of LETTERS) if (pc({ letter, acc }) === mod12(midi)) out.push({ letter, acc });
  return out;
}

/** "D", "F#", "F♯", "Bb", "B♭", "Db" (a letter, then sharps or flats). */
export function parseNote(s: string): Spelled {
  const m = /^([A-Ga-g])([#♯]*|[b♭]*)$/.exec(s.trim());
  if (!m) throw new Error(`Bad note: ${s}`);
  const signs = m[2];
  const acc = signs ? (signs[0] === "#" || signs[0] === "♯" ? signs.length : -signs.length) : 0;
  return { letter: m[1].toUpperCase() as Letter, acc };
}

/** "D F# A" or "D, F♯, A" */
export function parseNotes(s: string): Spelled[] {
  return s
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(parseNote);
}

export function letterAbove(letter: Letter, steps: number): Letter {
  return LETTERS[(LETTERS.indexOf(letter) + steps) % 7];
}

/** The note `semis` above `from`, written on the letter `steps` letters up. */
export function spellAbove(from: Spelled, steps: number, semis: number): Spelled {
  const letter = letterAbove(from.letter, steps);
  const natural = NATURAL[LETTERS.indexOf(letter)];
  let acc = mod12(pc(from) + semis - natural);
  if (acc > 6) acc -= 12;
  return { letter, acc };
}

/** Root, 3 and 5, every other letter. */
export function triad(root: Spelled, q: Quality): Spelled[] {
  const [third, fifth] = SHAPE[q];
  return [root, spellAbove(root, 2, third), spellAbove(root, 4, fifth)];
}

/** Keys in between, going up from `a` to `b` (C to E is 3). */
export function keysBetween(a: Spelled, b: Spelled): number {
  const up = mod12(pc(b) - pc(a));
  return Math.max(0, (up === 0 ? 12 : up) - 1);
}

/** Major, minor, diminished or augmented, from three notes in root position; null if none. */
export function qualityOf(notes: Spelled[]): Quality | null {
  if (notes.length !== 3) return null;
  const a = keysBetween(notes[0], notes[1]);
  const b = keysBetween(notes[1], notes[2]);
  return QUALITIES.find((q) => COUNTS[q][0] === a && COUNTS[q][1] === b) ?? null;
}

export function hasDoubleAccidental(notes: Spelled[]): boolean {
  return notes.some((n) => Math.abs(n.acc) > 1);
}

/** "D major", "F♯ minor" */
export function chordName(root: Spelled, q: Quality): string {
  return `${noteName(root)} ${QUALITY_NAME[q]}`;
}

/** The note that falls on this MIDI number in a given octave (C4 = 60), for drawing on the keys. */
export function midiAtOrAbove(n: Spelled, lowest: number): number {
  let m = lowest + mod12(pc(n) - mod12(lowest));
  if (m < lowest) m += 12;
  return m;
}

/**
 * Root position on the keys: the root at or above `lowest`, then the 3 and 5 above it.
 */
export function triadMidis(root: Spelled, q: Quality, lowest: number): number[] {
  const r = midiAtOrAbove(root, lowest);
  const [third, fifth] = SHAPE[q];
  return [r, r + third, r + fifth];
}

/**
 * The sheet's one-note neighbours of a major chord (Extra Credit X2): the 3 down
 * a half step, the 5 up a whole step, the root down a half step. Each keeps two notes.
 */
export type Move = "3down" | "5up" | "1down";
export const MOVES: Move[] = ["3down", "5up", "1down"];

export function neighbour(root: Spelled, move: Move): { from: Spelled; to: Spelled; root: Spelled; quality: Quality; notes: Spelled[] } {
  const [r, third, fifth] = triad(root, "maj");
  if (move === "3down") {
    const to = spellAbove(r, 2, 3);
    return { from: third, to, root: r, quality: "min", notes: [r, to, fifth] };
  }
  if (move === "5up") {
    const to = spellAbove(r, 5, 9);
    return { from: fifth, to, root: to, quality: "min", notes: [to, r, third] };
  }
  const to = spellAbove(r, 6, 11);
  return { from: r, to, root: third, quality: "min", notes: [third, fifth, to] };
}
