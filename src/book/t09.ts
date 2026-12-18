import { keysBetween, noteName, pc, sameNote, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { majorOf, sp, stackUp } from "./common";
import { seventh, type Seventh } from "./t08";

/** Chords in a Major Key (T09), book pages 91 to 96. Answers: Skills Check Key pages 22 and 23. */

const KEY_SEVENTHS: Seventh[] = ["maj7", "m7", "m7", "maj7", "dom7", "m7", "hdim"];
const NUMERALS7 = ["Imaj7", "ii7", "iii7", "IVmaj7", "V7", "vi7", "viiø7"];
const QWORD: Record<Seventh, string> = { maj7: "maj7", m7: "m7", dom7: "dominant", hdim: "half-dim", dim7: "dim7" };
const QUALS: Seventh[] = ["maj7", "m7", "dom7", "hdim"];
const TRIAD_UNDER: Record<Seventh, string> = { maj7: "Major", dom7: "Major", m7: "Minor", hdim: "Dim", dim7: "Dim" };
/** The way this sheet writes them: Gmaj7, Am7, D7, F♯ø7. */
const sym = (root: Spelled, s: Seventh) => `${noteName(root)}${{ maj7: "maj7", dom7: "7", m7: "m7", hdim: "ø7", dim7: "dim7" }[s]}`;
const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const notesOf = (s: string) => s.split("-").map(sp);
const LABELS = ["root", "3", "5", "7"];
const ORDER_B = [5, 2, 7, 1, 4, 6, 3];
const gapsOf = (ns: Spelled[]) => [0, 1, 2].map((i) => keysBetween(ns[i], ns[i + 1]));
const typeOf = (ns: Spelled[]) => QUALS.find((s) => seventh(ns[0], s).every((n, i) => pc(n) === pc(ns[i])))!;

function chordAt(key: Spelled, degree: number) {
  const root = majorOf(key)[degree - 1];
  const s = KEY_SEVENTHS[degree - 1];
  return { root, s, notes: seventh(root, s), name: sym(root, s), numeral: NUMERALS7[degree - 1] };
}

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "deg": {
      // Exercises 1 and 4, skill 4, X1 and X2: the seventh chord on a degree of a key.
      const key = sp(a);
      const d = Number(b);
      const c = chordAt(key, d);
      return {
        prompt: `${noteName(key)} major, the ${d} chord: its four notes, root first.`,
        help: "Every other note of the scale, from that degree.",
        answer: { kind: "notes", notes: c.notes, labels: LABELS },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 4) return "";
          const slip = g.notes.find((x, i) => x.letter === c.notes[i].letter && x.acc !== c.notes[i].acc);
          if (slip) {
            const want = c.notes.find((n) => n.letter === slip.letter)!;
            return `Every note comes from the key: ${noteName(key)} major has ${noteName(want)}, not ${noteName(slip)}.`;
          }
          return `Spell ${noteName(key)} major (${said(majorOf(key))}), start on degree ${d} and take every other note.`;
        },
        label: `${c.name} in ${noteName(key)}`,
        answerText: `${said(c.notes)} (${c.name}, ${c.numeral})`,
        sound: stackUp(c.notes, 55),
      };
    }
    case "dname": {
      // Exercises 1 and 4, skill 5, X1: name the chord on a degree.
      const key = sp(a);
      const d = Number(b);
      const c = chordAt(key, d);
      return {
        prompt: `${noteName(key)} major, the ${d} chord: its name?`,
        answer: { kind: "choice", options: QUALS.map((s) => sym(c.root, s)), right: [c.name], cols: 2 },
        why: () => `The quality comes from the degree, not the letter: 1 and 4 maj7, 2, 3 and 6 m7, 5 dominant, 7 half-dim.`,
        label: `Degree ${d} in ${noteName(key)}`,
        sound: stackUp(c.notes, 55),
      };
    }
    case "gaps": {
      // Exercise 2 and skill 3: count the gaps.
      const ns = notesOf(a);
      const gaps = gapsOf(ns);
      return {
        prompt: `${said(ns)}: count the keys in between, bottom to top.`,
        answer: { kind: "seq", tokens: ["1", "2", "3", "4"], right: gaps.map(String), labels: ["1 to 3", "3 to 5", "5 to 7"] },
        why: (g) => {
          if (g.kind === "seq" && g.values.every((v, i) => Number(v) === gaps[i] + 1)) return "One more every time: that counts moves. Our count is the keys in between only.";
          return "Start on the key just above the lower note and stop on the key just below the upper one.";
        },
        label: `Gaps of ${said(ns)}`,
        sound: stackUp(ns, 55),
      };
    }
    case "qual": {
      const ns = notesOf(a);
      const s = typeOf(ns);
      return {
        prompt: `${said(ns)}: which quality?`,
        help: "maj7 3 2 3, m7 2 3 2, dominant 3 2 2, half-dim 2 2 3.",
        answer: { kind: "choice", options: QUALS.map((x) => QWORD[x]), right: [QWORD[s]], cols: 2 },
        why: () => `Its gaps are ${gapsOf(ns).join(" ")}. Match them to the four recipes.`,
        label: `Quality of ${said(ns)}`,
        sound: stackUp(ns, 55),
      };
    }
    case "under": {
      const ns = notesOf(a);
      const s = typeOf(ns);
      const r = noteName(ns[0]);
      return {
        prompt: `${said(ns)}: take off the top note. Which triad is left?`,
        answer: { kind: "choice", options: [`${r} Major`, `${r} Minor`, `${r} Dim`], right: [`${r} ${TRIAD_UNDER[s]}`], cols: 3 },
        why: () => `Count the first two gaps: ${gapsOf(ns).slice(0, 2).join(" ")}. Major is 3 2, minor 2 3, dim 2 2.`,
        label: `Triad under ${said(ns)}`,
        sound: stackUp(ns.slice(0, 3), 55),
      };
    }
    case "home": {
      // Exercise 3 and skill 6: the key a dominant 7 belongs to.
      const root = sp(a);
      const home = spellAbove(root, 3, 5);
      return {
        prompt: `${noteName(root)}7 is the 5 chord of which major key?`,
        answer: { kind: "notes", notes: [home] },
        why: (g) => {
          const x = g.kind === "notes" && g.notes.length === 1 ? g.notes[0] : null;
          if (x && pc(x) === pc(spellAbove(root, 4, 7))) return `That one is up a fifth. Home is below: from ${noteName(root)}, go down five letters.`;
          return `${noteName(root)} is degree 5 of its key. Count down five letters from ${noteName(root)} to find degree 1.`;
        },
        label: `Home of ${noteName(root)}7`,
        answerText: `${noteName(home)} major`,
        sound: [...stackUp(seventh(root, "dom7"), 55), ...stackUp(majorOf(home).filter((_, i) => i % 2 === 0).slice(0, 3), 55)],
      };
    }
    case "num": {
      // Skill 2: the seven numerals.
      const order = b === "B" ? ORDER_B : [1, 2, 3, 4, 5, 6, 7];
      return {
        prompt: b === "B" ? "The numerals in the order 5, 2, 7, 1, 4, 6, 3." : "All seven numerals, in order.",
        help: "Capitals for the major ones, small letters for the minor ones.",
        answer: { kind: "seq", tokens: [...NUMERALS7, "II7", "v7", "vii7"].sort(), right: order.map((d) => NUMERALS7[d - 1]), labels: order.map(String) },
        why: () => "Big letters for the major triads underneath (I, IV, V), small for the minor ones (ii, iii, vi); vii carries ø7.",
        label: b === "B" ? "Numerals, mixed order" : "Numerals in order",
      };
    }
    case "pattern": {
      // Skill 1: the qualities, then the triads, up or down.
      const down = b === "down";
      const order = down ? [7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7];
      const triads = a === "t";
      return {
        prompt: `${triads ? "The triads under them" : "The seven qualities"}, ${down ? "7 down to 1" : "1 to 7"}.`,
        answer: triads
          ? { kind: "seq", tokens: ["Major", "Minor", "Dim"], right: order.map((d) => TRIAD_UNDER[KEY_SEVENTHS[d - 1]]), labels: order.map(String) }
          : { kind: "seq", tokens: ["maj7", "m7", "dominant", "half-dim"], right: order.map((d) => QWORD[KEY_SEVENTHS[d - 1]]), labels: order.map(String) },
        why: () => (triads ? "Major on 1, 4 and 5; minor on 2, 3 and 6; dim on 7." : "maj7 on 1 and 4, m7 on 2, 3 and 6, dominant on 5, half-dim on 7."),
        label: `${triads ? "Triads" : "Qualities"}, ${down ? "7 to 1" : "1 to 7"}`,
      };
    }
    case "hear": {
      // Skill 7: is it dominant?
      const s = a as Seventh;
      const root = sp(b);
      const ns = seventh(root, s);
      return {
        prompt: "Listen. Is this chord dominant?",
        help: "Play it again as often as you like.",
        show: { play: { chords: [stackUp(ns, 55)] } },
        answer: { kind: "choice", options: ["Dominant", "Not dominant"], right: [s === "dom7" ? "Dominant" : "Not dominant"], cols: 2 },
        why: () => "A dominant 7 leans: it wants to go somewhere. The maj7 rests, dreamy; the m7 is softer; the half-dim sounds dark.",
        label: `Hear it (${sym(root, s)})`,
        answerText: s === "dom7" ? "Dominant" : `Not dominant: ${QWORD[s]}`,
      };
    }
    case "share": {
      // X2: what the 5 and 7 chords share.
      const key = sp(a);
      const five = chordAt(key, 5).notes;
      const seven = chordAt(key, 7).notes;
      const shared = five.filter((n) => seven.some((m) => sameNote(m, n)));
      return {
        prompt: `${noteName(key)} major: the 5 chord and the 7 chord share which three notes?`,
        answer: { kind: "notes", notes: shared, anyOrder: true },
        why: () => `Write both: ${chordAt(key, 5).name} is ${said(five)}, ${chordAt(key, 7).name} is ${said(seven)}. Circle what they have in common.`,
        label: `Shared notes in ${noteName(key)}`,
        sound: stackUp(shared, 60),
      };
    }
    case "chain": {
      // X4: down in fifths, in a key.
      const key = sp(a);
      const degrees = [1, 4, 7, 3, 6, 2, 5, 1];
      const names = degrees.map((d) => chordAt(key, d).name);
      const all = [1, 2, 3, 4, 5, 6, 7].map((d) => chordAt(key, d).name);
      const outside = sym(spellAbove(key, 6, 10), "dom7");
      return {
        prompt: `Down in fifths, Imaj7 IVmaj7 viiø7 iii7 vi7 ii7 V7 Imaj7, in ${noteName(key)} major.`,
        answer: { kind: "seq", tokens: [...all, outside].sort(), right: names, labels: degrees.map(String) },
        why: () => `Every root is a note of ${noteName(key)} major. A fifth down from ${noteName(chordAt(key, 4).root)}, inside the key, is ${noteName(chordAt(key, 7).root)}: ${chordAt(key, 7).name}.`,
        label: `Down in fifths in ${noteName(key)}`,
      };
    }
  }
  throw new Error(`T09: unknown item ${id}`);
}

const EX2 = ["D-F♯-A-C", "A-C-E-G", "F♯-A-C-E"];
const three = (n: string) => [`gaps:${n}`, `qual:${n}`, `under:${n}`];
const KEYS = ["C", "G", "F", "D", "B♭", "A", "E♭", "E"];
const allSevenths = KEYS.flatMap((k) => [1, 2, 3, 4, 5, 6, 7].map((d) => chordAt(sp(k), d).notes.map(noteName).join("-")));

export const T09: Chapter = {
  id: "t09",
  code: "T09",
  title: "Chords in a Major Key",
  pages: "book pages 91 to 96",
  steps: [
    {
      name: "1 Build the seven in G major",
      blurb: "One seventh chord on every step of G major.",
      sheet: [2, 3, 4, 5, 6, 7].map((d) => `deg:G:${d}`),
      pool: KEYS.flatMap((k) => [1, 2, 3, 4, 5, 6, 7].map((d) => `deg:${k}:${d}`)),
      perRound: 7,
    },
    {
      name: "2 Count the gaps",
      blurb: "Three gaps, the quality, then the triad under it.",
      sheet: EX2.flatMap(three),
      pool: [...new Set(allSevenths)].flatMap(three),
      perRound: 9,
    },
    {
      name: "3 One dominant, one home",
      blurb: "The one major key each dominant 7 belongs to.",
      sheet: ["G", "D", "C", "A", "F", "E"].map((r) => `home:${r}`),
      pool: ["C", "G", "D", "A", "E", "B", "F", "B♭", "E♭", "A♭"].map((r) => `home:${r}`),
      perRound: 6,
    },
    {
      name: "4 Color it on the keys",
      blurb: "F major: the 2 chord and the 5 chord, notes and names.",
      sheet: ["deg:F:2", "dname:F:2", "deg:F:5", "dname:F:5"],
      pool: KEYS.flatMap((k) => [2, 5].flatMap((d) => [`deg:${k}:${d}`, `dname:${k}:${d}`])),
      perRound: 6,
    },
    {
      name: "X1 Same pattern, harder spelling",
      blurb: "Extra credit: the 5 and 7 chords of E♭ major, the 3 and 7 chords of A major.",
      sheet: ["E♭:5", "E♭:7", "A:3", "A:7"].flatMap((x) => [`dname:${x}`, `deg:${x}`]),
      pool: ["E♭", "A♭", "A", "E", "B", "D♭"].flatMap((k) => [3, 5, 7].flatMap((d) => [`dname:${k}:${d}`, `deg:${k}:${d}`])),
      perRound: 8,
    },
    {
      name: "X2 The 7 chord hides inside the 5 chord",
      blurb: "Extra credit: both chords in F and in D major, and what they share.",
      sheet: ["deg:F:5", "deg:F:7", "share:F", "deg:D:5", "deg:D:7", "share:D"],
      pool: ["C", "G", "F", "D", "B♭", "A"].flatMap((k) => [`deg:${k}:5`, `deg:${k}:7`, `share:${k}`]),
      perRound: 6,
    },
    {
      name: "X4 Down in fifths",
      blurb: "Extra credit: the chain written in G major.",
      sheet: ["chain:G"],
      pool: ["chain:G", "chain:F", "chain:D", "chain:B♭", "chain:A"],
      perRound: 2,
    },
  ],
  skills: {
    A: [
      "pattern:q:up", "pattern:t:up",
      "num::A",
      ...["E-G-B-D", "C-E-G-B♭", "B-D-F-A", "G-B-D-F♯"].flatMap((n) => [`gaps:${n}`, `qual:${n}`]),
      ...[1, 2, 3, 4, 5, 6, 7].map((d) => `deg:G:${d}`),
      "dname:G:2", "dname:F:5", "dname:C:7", "dname:D:4",
      ...["G", "D", "A", "C"].map((r) => `home:${r}`),
      ...["dom7:C", "maj7:F", "m7:D", "dom7:A", "hdim:B", "dom7:E"].map((x) => `hear:${x}`),
    ],
    B: [
      "pattern:t:down", "pattern:q:down",
      "num::B",
      ...["D-F-A-C", "E-G♯-B-D", "C♯-E-G-B", "E♭-G-B♭-D"].flatMap((n) => [`gaps:${n}`, `qual:${n}`]),
      ...[1, 2, 3, 4, 5, 6, 7].map((d) => `deg:F:${d}`),
      "dname:F:2", "dname:G:5", "dname:G:7", "dname:C:6",
      ...["F", "E", "B♭", "B"].map((r) => `home:${r}`),
      ...["m7:A", "dom7:G", "maj7:E♭", "dom7:D", "hdim:F♯", "m7:E"].map((x) => `hear:${x}`),
    ],
  },
  atLesson:
    "Skill 1 is said aloud and skills 4, 5 and 6 are played at the piano, naming each chord; here you write them. Exercise 5, X3 (the progression drill, a run seen on its screen) and X4 played in C and in G are checked in the lesson.",
  item,
};
