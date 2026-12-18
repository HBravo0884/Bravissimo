import { midiOf, parsePitch, type Letter } from "../music/pitch";
import { keyNames, letterAbove, mod12, noteName, parseNote, pc, spellAbove, triad, triadMidis, type Quality, type Spelled } from "../music/triads";
import type { Given } from "./model";

/** The book's interval table: keys in between, black and white, never the two you play. */
export const INTERVALS = [
  { n: -1, name: "Unison", short: "unison", song: "Jingle Bells" },
  { n: 0, name: "Minor 2nd", short: "m2", song: "the Jaws theme" },
  { n: 1, name: "Major 2nd", short: "M2", song: "Happy Birthday" },
  { n: 2, name: "Minor 3rd", short: "m3", song: "Greensleeves" },
  { n: 3, name: "Major 3rd", short: "M3", song: "When the Saints" },
  { n: 4, name: "Perfect 4th", short: "P4", song: "Amazing Grace" },
  { n: 5, name: "Tritone", short: "TT", song: "The Simpsons" },
  { n: 6, name: "Perfect 5th", short: "P5", song: "Twinkle, Twinkle" },
  { n: 7, name: "Minor 6th", short: "m6", song: "the Love Story theme" },
  { n: 8, name: "Major 6th", short: "M6", song: "My Bonnie" },
  { n: 9, name: "Minor 7th", short: "m7", song: "Somewhere, West Side Story" },
  { n: 10, name: "Major 7th", short: "M7", song: "Take On Me" },
  { n: 11, name: "Octave", short: "P8", song: "Over the Rainbow" },
] as const;

export const intervalByShort = (s: string) => INTERVALS.find((i) => i.short === s)!;
export const intervalByCount = (n: number) => INTERVALS.find((i) => i.n === n)!;

/** Letter steps for each interval, so the landing note gets the right letter. */
const LETTER_STEPS: Record<string, number> = { unison: 0, m2: 1, M2: 1, m3: 2, M3: 2, P4: 3, TT: 3, P5: 4, m6: 5, M6: 5, m7: 6, M7: 6, P8: 0 };

/** The note an interval above `from` lands on, spelled by letter (C up a minor 3rd: E♭). */
export function intervalUp(from: Spelled, short: string): Spelled {
  const semis = intervalByShort(short).n + 1;
  const letter = letterAbove(from.letter, LETTER_STEPS[short]);
  const natural = pc({ letter, acc: 0 });
  let acc = mod12(pc(from) + semis - natural);
  if (acc > 6) acc -= 12;
  return { letter, acc };
}

/** Keys in between going up from a to b (a and b inside one octave). */
export const between = (a: Spelled, b: Spelled) => mod12(pc(b) - pc(a)) - 1;

/** MIDI of a pitch like "G4" or "F♯3". */
export const midi = (s: string) => midiOf(parsePitch(s));

/** MIDI of a spelled note at or above a key. */
export function at(n: Spelled, lowest: number): number {
  let m = lowest + mod12(pc(n) - lowest);
  if (m < lowest) m += 12;
  return m;
}

export const WHITE: Letter[] = ["C", "D", "E", "F", "G", "A", "B"];
export const SHARPS = ["C♯", "D♯", "F♯", "G♯", "A♯"];
export const FLATS = ["D♭", "E♭", "G♭", "A♭", "B♭"];
/** Twelve roots, spelled the plain way (flats for the black keys, F♯ for the sixth). */
export const ROOTS12 = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];

export const nm = (n: Spelled) => noteName(n);
export const sp = parseNote;
export const isBlack = (n: Spelled) => [1, 3, 6, 8, 10].includes(pc(n));
export const otherName = (n: Spelled) => keyNames(pc(n) + 60).find((x) => !(x.letter === n.letter && x.acc === n.acc))!;

export function givenNote(g: Given): Spelled | null {
  return g.kind === "notes" && g.notes.length === 1 ? g.notes[0] : null;
}

/** Deterministic shuffle of a pool, so "New ones" pools are the same list every time. */
export function cross<A, B>(as: readonly A[], bs: readonly B[]): [A, B][] {
  return as.flatMap((a) => bs.map((b) => [a, b] as [A, B]));
}

/* ------------------------------ keys and chords ----------------------------- */

/** Seven notes up from a home, one letter each, `semis` above home. */
export const scaleFrom = (root: Spelled, semis: readonly number[]): Spelled[] => semis.map((s, i) => spellAbove(root, i, s));

export const MAJOR_SEMIS = [0, 2, 4, 5, 7, 9, 11] as const;
export const MINOR_SEMIS = { nat: [0, 2, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], mel: [0, 2, 3, 5, 7, 9, 11] } as const;
export type MinorForm = keyof typeof MINOR_SEMIS;
export const FORM_NAME: Record<MinorForm, string> = { nat: "natural", harm: "harmonic", mel: "melodic" };

/** The seven notes of a major key, from home. */
export const majorOf = (root: Spelled) => scaleFrom(root, MAJOR_SEMIS);

export const NUMERALS = ["I", "ii", "iii", "IV", "V", "vi", "vii°"] as const;
const KEY_QUALITIES: Quality[] = ["maj", "min", "min", "maj", "maj", "min", "dim"];

/** "C", "Dm", "Bdim", "F♯m": chords written the way the book writes them in a key. */
export const chordShort = (root: Spelled, q: Quality) => `${noteName(root)}${q === "maj" ? "" : q === "min" ? "m" : q}`;

/** The chord on each degree of a major key. */
export function chordsOf(key: Spelled) {
  return majorOf(key).map((root, i) => ({ numeral: NUMERALS[i], degree: i + 1, root, q: KEY_QUALITIES[i], name: chordShort(root, KEY_QUALITIES[i]) }));
}

export const qualityOfNumeral = (numeral: string): Quality => KEY_QUALITIES[NUMERALS.indexOf(numeral as (typeof NUMERALS)[number])];

/** MIDI notes of a chord, root at or above `lowest`. */
export const chordMidis = (root: Spelled, q: Quality, lowest = 55) => triadMidis(root, q, lowest);

/** MIDI of notes stacked upward, each above the last, the first at or above `from`. */
export function stackUp(ns: Spelled[], from = 57): number[] {
  let last = from - 1;
  return ns.map((n) => {
    let m = from + mod12(pc(n) - from);
    while (m <= last) m += 12;
    last = m;
    return m;
  });
}

/** A triad in a position, bottom to top: 0 root position, 1 first inversion, 2 second inversion. */
export const inPosition = (root: Spelled, q: Quality, pos: number): Spelled[] => {
  const t = triad(root, q);
  return [...t.slice(pos), ...t.slice(0, pos)];
};

export const POSITION_NAME = ["root position", "first inversion", "second inversion"] as const;
export const POSITION_SHORT = ["root", "first", "second"] as const;
