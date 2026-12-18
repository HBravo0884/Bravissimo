import type { Chapter } from "./model";
import { T00 } from "./t00";
import { N1 } from "./n1";
import { T01 } from "./t01";
import { T03 } from "./t03";
import { T04 } from "./t04";
import { T05 } from "./t05";
import { T06 } from "./t06";
import { T13 } from "./t13";
import { T07 } from "./t07";
import { T08 } from "./t08";
import { T09 } from "./t09";
import { T10 } from "./t10";
import { T14 } from "./t14";
import { TE2 } from "./te2";
import { T11 } from "./t11";
import { T12 } from "./t12";
import { T15 } from "./t15";
import { T16 } from "./t16";
import { T17 } from "./t17";
import { TE3 } from "./te3";
import { T18 } from "./t18";
import { T19 } from "./t19";
import { T20 } from "./t20";
import { T21 } from "./t21";
import { T22 } from "./t22";
import { T23 } from "./t23";
import { T24 } from "./t24";
import { T25 } from "./t25";
import { T26 } from "./t26";
import { T27 } from "./t27";
import { T28 } from "./t28";
import { TE1 } from "./te1";

/**
 * Every chapter of the theory book that has a Skills Check, in the book's order
 * (Skills Check Key, 17 Dec 2026 revision). `game` is the game that plays it:
 * a chapter game ("book-t00"), the triads game, or none yet.
 */
export interface BookEntry {
  /** Internal only: file names, ids and the teacher key use it; students never see it. */
  code: string;
  /** The chapter's place in the book, 1 to 33: what students see instead of the code. */
  n: number;
  title: string;
  pages: string;
  game: string | null;
}

const READY: Record<string, Chapter> = Object.fromEntries([T00, N1, T01, T03, T04, T05, T06, T13, T07, T08, T09, T10, T14, TE2, T11, T12, T15, T16, T17, TE3, T18, T19, T20, T21, T22, T23, T24, T25, T26, T27, T28, TE1].map((c) => [c.code, c]));

const TOC: [string, string, number, number][] = [
  ["T00", "Find the Notes", 8, 14],
  ["N1", "The Grand Staff", 15, 19],
  ["T01", "Intervals", 30, 35],
  ["T02", "Major and Minor Triads", 36, 41],
  ["T03", "The Major Scale Pattern", 42, 48],
  ["T04", "The Number System", 49, 54],
  ["T05", "The 1, 4 and 5 Chords", 55, 60],
  ["T06", "The Circle of Fifths", 61, 67],
  ["T13", "The Minor Scales", 68, 74],
  ["T07", "Inversions", 75, 81],
  ["T08", "Seventh Chords", 84, 90],
  ["T09", "Chords in a Major Key", 91, 96],
  ["T10", "Harmonic Function", 97, 103],
  ["T14", "Pentatonic and Blues Scales", 104, 110],
  ["TE2", "Left-Hand Patterns from a Chart", 111, 117],
  ["T11", "The Modes", 118, 146],
  ["T12", "Voice Leading", 147, 153],
  ["T15", "ii V7 I in Major and Minor", 154, 160],
  ["T16", "Sus Chords", 161, 167],
  ["T17", "Extensions: 9, 11 and 13", 168, 174],
  ["TE3", "The Jazz Left Hand", 175, 181],
  ["T18", "Tritone Substitution", 182, 188],
  ["T19", "Altered Dominants", 189, 195],
  ["T20", "Turnarounds, Intros and Endings", 196, 202],
  ["T21", "The Melodic Minor Modes", 203, 209],
  ["T22", "Diminished and Whole-Tone Scales", 210, 216],
  ["T23", "Fourth Chords and So What Chords", 217, 223],
  ["T24", "Upper Structures", 224, 230],
  ["T25", "Four-Note Scales", 231, 237],
  ["T26", "Block Chords", 238, 244],
  ["T27", "Salsa and Latin Jazz", 245, 251],
  ["T28", "Pentatonics over Chords", 252, 258],
  ["TE1", "Scale and Arpeggio Fingerings", 267, 277],
];

export const BOOK: BookEntry[] = TOC.map(([code, title, first, last], i) => ({
  code,
  n: i + 1,
  title,
  pages: `pages ${first} to ${last}`,
  game: code === "T02" ? "triads" : READY[code] ? `book-${code.toLowerCase()}` : null,
}));

export const CHAPTERS: Chapter[] = BOOK.map((b) => READY[b.code]).filter(Boolean);

/** The chapter a game id plays ("book-t00"), or null. */
export function chapterOf(game: string): Chapter | null {
  if (!game.startsWith("book-")) return null;
  return CHAPTERS.find((c) => `book-${c.id}` === game) ?? null;
}
