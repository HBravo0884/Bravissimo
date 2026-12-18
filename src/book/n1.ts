import { diatonicIndex, fromDiatonic, midiOf, parsePitch, pitchName, type Letter } from "../music/pitch";
import { staffStep, type Clef } from "../music/staff";
import type { BookItem, Chapter } from "./model";
import { givenNote } from "./common";

/** The Grand Staff (N1), book pages 15 to 19. Answers: Skills Check Key pages 3 and 4. */

const SAYINGS: Record<string, { title: string; letters: Letter[]; saying: string }> = {
  "treble-lines": { title: "Treble lines", letters: ["E", "G", "B", "D", "F"], saying: "Every Good Burger Deserves Fries" },
  "treble-spaces": { title: "Treble spaces", letters: ["F", "A", "C", "E"], saying: "the spaces spell FACE" },
  "bass-lines": { title: "Bass lines", letters: ["G", "B", "D", "F", "A"], saying: "Good Burritos Dont Fall Apart" },
  "bass-spaces": { title: "Bass spaces", letters: ["A", "C", "E", "G"], saying: "All Cows Eat Grass" },
};

const BOTTOM: Record<Clef, string> = { treble: "E4", bass: "G2" };
const cap = (c: Clef) => (c === "treble" ? "Treble" : "Bass");

/** A place on the staff, short, as the answer buttons say it: "line 2", "space 3", "space under". */
function placeOf(step: number): string {
  if (step === -2) return "little line under";
  if (step === 10) return "little line over";
  if (step === -1) return "space under";
  if (step === 9) return "space over";
  if (step < -1 || step > 9) return "past the staff";
  return step % 2 === 0 ? `line ${step / 2 + 1}` : `space ${(step + 1) / 2}`;
}

/** The same place in a sentence: "on line 2", "in the space under the staff". */
function placeIn(step: number): string {
  if (step === -2) return "on the little line under the staff";
  if (step === 10) return "on the little line over the staff";
  if (step === -1) return "in the space under the staff";
  if (step === 9) return "in the space over the staff";
  return step % 2 === 0 ? `on line ${step / 2 + 1}` : `in space ${(step + 1) / 2}`;
}

const PLACES = ["line 1", "line 2", "line 3", "line 4", "line 5", "space 1", "space 2", "space 3", "space 4", "space under", "space over", "little line under", "little line over"];

/** The places a letter has on one staff, from the little line under it to the little line over it. */
function placesOf(clef: Clef, L: Letter): number[] {
  return Array.from({ length: 13 }, (_, i) => i - 2).filter((s) => stepToPitch(clef, s).letter === L);
}

function stepToPitch(clef: Clef, step: number) {
  return fromDiatonic(diatonicIndex(parsePitch(BOTTOM[clef])) + step);
}

/** A keyboard window two octaves wide with the note inside it, and middle C dotted. */
function windowFor(m: number) {
  return m < 48 ? 36 : m > 72 ? 60 : 48;
}

const sayingWhy = (clef: Clef) =>
  clef === "treble"
    ? "Those are the bass staff's letters. On the treble staff the lines are E G B D F and the spaces F A C E, bottom up."
    : "Those are the treble staff's letters. On the bass staff the lines are G B D F A and the spaces A C E G, bottom up.";

function item(id: string): BookItem {
  const [kind, a, b, c] = id.split(":");
  switch (kind) {
    case "staff": {
      const clef = a as Clef;
      const p = parsePitch(b);
      const step = staffStep(p, clef);
      return {
        prompt: "Name the note.",
        help: step < -1 || step > 9 ? "Past the staff: lines and spaces keep taking turns." : undefined,
        show: { staff: { clef, notes: [{ pitch: p, staff: clef }], layout: "single" } },
        answer: { kind: "notes", notes: [{ letter: p.letter, acc: 0 }] },
        why: (g) => {
          const n = givenNote(g);
          if (!n) return "";
          const d = (diatonicIndex({ letter: n.letter, octave: 4 }) - diatonicIndex({ letter: p.letter, octave: 4 }) + 7) % 7;
          if (clef === "treble" && d === 2) return sayingWhy("treble");
          if (clef === "bass" && d === 5) return sayingWhy("bass");
          return `Count from the bottom line: ${clef === "treble" ? "E" : "G"}, then every line and space in turn.`;
        },
        label: `${cap(clef)} ${pitchName(p)}`,
        sound: [midiOf(p)],
      };
    }
    case "where": {
      // Exercise 3: which line, which space; the note is shown.
      const clef = a as Clef;
      const p = parsePitch(b);
      const step = staffStep(p, clef);
      const line = step % 2 === 0;
      const n = line ? step / 2 + 1 : (step + 1) / 2;
      return {
        prompt: `${cap(clef)} ${p.letter}: which ${line ? "line" : "space"}?`,
        help: "Lines and spaces are numbered from the bottom up.",
        show: { staff: { clef, notes: [{ pitch: p, staff: clef }], layout: "single" } },
        answer: { kind: "number", n, from: 1, to: line ? 5 : 4 },
        why: () => "Line 1 and space 1 are at the bottom. Number them going up.",
        label: `${cap(clef)} ${p.letter}, ${line ? "line" : "space"} ${n}`,
      };
    }
    case "clef": {
      const clef = a as Clef;
      const n = clef === "treble" ? 2 : 4;
      return {
        prompt: clef === "treble" ? "The treble clef curls around which line?" : "The bass clef's two dots hug which line?",
        show: { staff: { clef, notes: [], layout: "single" } },
        answer: { kind: "number", n, from: 1, to: 5 },
        why: () => (clef === "treble" ? "The treble clef is the G clef: it curls around the G line, line 2." : "The bass clef is the F clef: its dots hug the F line, line 4."),
        label: `${cap(clef)} clef line`,
      };
    }
    case "spot": {
      // Skill 5: a spot named, the note given back.
      const clef = a as Clef;
      const line = b === "line";
      const k = Number(c);
      const step = line ? (k - 1) * 2 : k * 2 - 1;
      const p = stepToPitch(clef, step);
      return {
        prompt: `${cap(clef)}, ${line ? "line" : "space"} ${k}: which note?`,
        help: "Count from the bottom.",
        answer: { kind: "notes", notes: [{ letter: p.letter, acc: 0 }] },
        why: () => sayingWhy(clef),
        label: `${cap(clef)} ${line ? "line" : "space"} ${k}`,
        sound: [midiOf(p)],
      };
    }
    case "say": {
      const s = SAYINGS[a];
      return {
        prompt: `${s.title}, bottom to top.`,
        help: `Say it: ${s.saying}.`,
        answer: { kind: "notes", notes: s.letters.map((letter) => ({ letter, acc: 0 })), labels: s.letters.map((_, i) => `${a.endsWith("lines") ? "line" : "space"} ${i + 1}`) },
        why: () => "Bottom up, one letter for each line or space.",
        label: s.title,
      };
    }
    case "piano": {
      const p = parsePitch(a);
      const m = midiOf(p);
      const clef: Clef = diatonicIndex(p) >= diatonicIndex(parsePitch("C4")) ? "treble" : "bass";
      return {
        prompt: "Tap this note's key.",
        help: "Middle C has the dot. Find it first, then climb.",
        show: { staff: { clef: "grand", notes: [{ pitch: p, staff: clef }], layout: "single" }, keys: { start: windowFor(m), octaves: 2, closeTop: true, labels: true, dots: [60] } },
        answer: { kind: "key", midis: [m] },
        why: (g) => (g.kind === "key" && g.midi % 12 === m % 12 ? "Right letter, wrong octave. Start at middle C, the dot, and count up or down." : "Name the note first, then find that letter on the keys."),
        label: `${pitchName(p)} on the keys`,
        answerText: `${p.letter}, ${m === 60 ? "middle C" : pitchName(p)}`,
        sound: [m],
      };
    }
    case "two": {
      // X2: a letter's second place on the staff.
      const clef = a as Clef;
      const L = b as Letter;
      const [first, second] = placesOf(clef, L);
      return {
        prompt: `${cap(clef)} ${L} sits ${placeIn(first)}. Where is its second place?`,
        help: "An octave up, a line becomes a space and a space a line.",
        answer: { kind: "choice", options: PLACES, right: [placeOf(second)], cols: 3 },
        why: () => `Step up from ${L}: line, space, line, naming each letter, until you reach ${L} again.`,
        label: `${cap(clef)} ${L}, two places`,
      };
    }
  }
  throw new Error(`N1: unknown item ${id}`);
}

const TREBLE = ["E4", "F4", "G4", "A4", "B4", "C5", "D5", "E5", "F5"];
const BASS = ["G2", "A2", "B2", "C3", "D3", "E3", "F3", "G3", "A3"];
const LEDGER_T = ["C4", "D4", "G5", "A5", "B5", "C6"];
const LEDGER_B = ["C4", "B3", "F2", "E2", "D2", "C2"];

export const N1: Chapter = {
  id: "n1",
  code: "N1",
  title: "The Grand Staff",
  pages: "book pages 15 to 19",
  steps: [
    {
      name: "1 Name the treble notes",
      blurb: "Every line and space once.",
      sheet: ["G4", "C5", "E4", "A4", "F5", "D5", "F4", "B4", "E5"].map((p) => `staff:treble:${p}`),
      pool: TREBLE.map((p) => `staff:treble:${p}`),
    },
    {
      name: "2 Name the bass notes",
      blurb: "The sayings change; counting from the bottom does not.",
      sheet: ["F3", "C3", "G2", "E3", "A3", "B2", "A2", "D3", "G3"].map((p) => `staff:bass:${p}`),
      pool: BASS.map((p) => `staff:bass:${p}`),
    },
    {
      name: "3 Which line, which space?",
      blurb: "Numbered from the bottom up.",
      sheet: ["where:treble:G4", "where:treble:C5", "where:treble:D5", "where:bass:B2", "where:bass:C3", "where:bass:E3", "clef:treble", "clef:bass"],
      pool: [...TREBLE.map((p) => `where:treble:${p}`), ...BASS.map((p) => `where:bass:${p}`), "clef:treble", "clef:bass"],
    },
    {
      name: "4 Same note on the piano",
      blurb: "Each note on the staff is one key. Find middle C first.",
      sheet: ["C4", "G4", "F3", "C5", "C3"].map((p) => `piano:${p}`),
      pool: ["C3", "D3", "E3", "F3", "G3", "A3", "B3", "C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"].map((p) => `piano:${p}`),
    },
    {
      name: "X1 Past the staff",
      blurb: "Extra credit: ledger lines.",
      sheet: ["treble:A5", "treble:G5", "treble:C4", "treble:D4", "bass:C4", "bass:B3", "bass:F2", "bass:E2"].map((x) => `staff:${x}`),
      pool: [...LEDGER_T.map((p) => `staff:treble:${p}`), ...LEDGER_B.map((p) => `staff:bass:${p}`)],
    },
    {
      name: "X2 Same letter, two places",
      blurb: "Extra credit: an octave up, a line becomes a space.",
      sheet: ["two:treble:E", "two:treble:F", "two:bass:A"],
      pool: (["treble", "bass"] as Clef[]).flatMap((cl) => (["C", "D", "E", "F", "G", "A", "B"] as Letter[]).filter((L) => placesOf(cl, L).length >= 2).map((L) => `two:${cl}:${L}`)),
      perRound: 6,
    },
  ],
  skills: {
    A: [
      "say:treble-lines", "say:treble-spaces", "say:bass-lines", "say:bass-spaces",
      "spot:treble:line:2", "spot:treble:space:3", "spot:bass:line:4", "spot:bass:space:1",
      "staff:treble:G4", "staff:treble:C5", "staff:treble:F4", "staff:treble:D5", "staff:bass:F3", "staff:bass:C3", "staff:bass:A2", "staff:bass:D3",
      "piano:C4", "piano:G4", "piano:F3", "piano:C5",
      "staff:treble:A5", "staff:treble:D4", "staff:bass:B3", "staff:bass:E2",
      "two:treble:E", "two:bass:A", "two:treble:F", "two:bass:G",
    ],
    B: [
      "say:treble-lines", "say:treble-spaces", "say:bass-lines", "say:bass-spaces",
      "spot:treble:line:4", "spot:treble:space:2", "spot:bass:line:2", "spot:bass:space:3",
      "staff:treble:E4", "staff:treble:B4", "staff:treble:A4", "staff:treble:F5", "staff:bass:G2", "staff:bass:E3", "staff:bass:B2", "staff:bass:A3",
      "piano:D4", "piano:B3", "piano:E5", "piano:G2",
      "staff:treble:G5", "staff:treble:C4", "staff:bass:C4", "staff:bass:F2",
      "two:treble:D", "two:bass:B", "two:treble:G", "two:treble:C",
    ],
  },
  atLesson: "Skill 6 (the G line, the F line and middle C shown and played), X3 (the timed drill on screen) and X4 (writing the notes) are done at the lesson.",
  item,
};
