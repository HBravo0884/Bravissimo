import { hasDoubleAccidental, keysBetween, noteName, pc, sameNote, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter, Given } from "./model";
import { sp, stackUp } from "./common";

/** Seventh Chords (T08), book pages 84 to 90. Answers: Skills Check Key pages 20 and 21. */

export type Seventh = "maj7" | "dom7" | "m7" | "hdim" | "dim7";
export const SEVENTHS: Seventh[] = ["maj7", "dom7", "m7", "hdim", "dim7"];
export const SEVENTH_NAME: Record<Seventh, string> = { maj7: "Major 7", dom7: "Dominant 7", m7: "Minor 7", hdim: "Half-diminished", dim7: "Diminished 7" };
const SEMIS: Record<Seventh, number[]> = { maj7: [0, 4, 7, 11], dom7: [0, 4, 7, 10], m7: [0, 3, 7, 10], hdim: [0, 3, 6, 10], dim7: [0, 3, 6, 9] };
/** Keys in between, bottom to top: Major 7 is 3 2 3. */
export const GAPS: Record<Seventh, number[]> = { maj7: [3, 2, 3], dom7: [3, 2, 2], m7: [2, 3, 2], hdim: [2, 2, 3], dim7: [2, 2, 2] };
const DEGREES: Record<Seventh, string[]> = { maj7: ["1", "3", "5", "7"], dom7: ["1", "3", "5", "♭7"], m7: ["1", "♭3", "5", "♭7"], hdim: ["1", "♭3", "♭5", "♭7"], dim7: ["1", "♭3", "♭5", "♭♭7"] };
const DEGREE_TOKENS = ["1", "♭3", "3", "♭5", "5", "♭♭7", "♭7", "7"];

/** A seventh chord, every other letter: root, 3, 5, 7. */
export const seventh = (root: Spelled, s: Seventh): Spelled[] => SEMIS[s].map((x, i) => spellAbove(root, i * 2, x));
export const symbolOf = (root: Spelled, s: Seventh) => `${noteName(root)}${{ maj7: "maj7", dom7: "7", m7: "m7", hdim: "ø", dim7: "dim7" }[s]}`;

/** Any of the sheet's ways to write a seventh: Fmaj7, GM7, C△, D7, A-7, Dm7, Bø, Dm7♭5, E°7, Adim7. */
export function parseSymbol(sym: string): { root: Spelled; s: Seventh } {
  const m = /^([A-G][♯♭]?)(.*)$/.exec(sym);
  if (!m) throw new Error(`not a symbol: ${sym}`);
  const rest = m[2];
  const s: Seventh | undefined =
    rest === "maj7" || rest === "M7" || rest === "△" ? "maj7" : rest === "7" ? "dom7" : rest === "m7" || rest === "-7" ? "m7" : rest === "ø" || rest === "m7♭5" ? "hdim" : rest === "dim7" || rest === "°7" ? "dim7" : undefined;
  if (!s) throw new Error(`not a seventh: ${sym}`);
  return { root: sp(m[1]), s };
}

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const LABELS = ["root", "3", "5", "7"];
const SLOT = ["the 3", "the 5", "the 7"];
const notesOf = (s: string) => s.split("-").map(sp);

/** Which seventh three gaps make, if any. */
const typeOfGaps = (g: number[]) => SEVENTHS.find((s) => GAPS[s].every((x, i) => x === g[i]));

function buildWhy(root: Spelled, s: Seventh, ns: Spelled[]) {
  return (g: Given) => {
    if (g.kind !== "notes" || g.notes.length !== 4) return "";
    if (g.notes.every((x, i) => pc(x) === pc(ns[i]))) return `Right keys. Now the letters: every other letter, so the 7th of ${noteName(root)} is a ${ns[3].letter}, even on a white key.`;
    if (!sameNote(g.notes[0], root)) return `Start on the root itself, ${noteName(root)}, then count up.`;
    const i = ns.findIndex((n, k) => k > 0 && !sameNote(n, g.notes[k]));
    if (i < 1) return "";
    return `Count up to ${SLOT[i - 1]}: ${keysBetween(ns[i - 1], ns[i])} keys in between ${noteName(ns[i - 1])} and it. ${SEVENTH_NAME[s]} is ${GAPS[s].join(" ")}.`;
  };
}

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "sev": {
      // Exercise 1: build one of the five on a root.
      const root = sp(a);
      const s = b as Seventh;
      const ns = seventh(root, s);
      return {
        prompt: `${noteName(root)}, ${SEVENTH_NAME[s]}: write it.`,
        help: `${GAPS[s].join(" ")} keys in between, bottom to top.`,
        answer: { kind: "notes", notes: ns, labels: LABELS },
        why: buildWhy(root, s, ns),
        label: symbolOf(root, s),
        sound: stackUp(ns, 55),
      };
    }
    case "sym": {
      // Skills 2, 3 and 4, X1: build from a symbol, written the sheet's way.
      const { root, s } = parseSymbol(a);
      const ns = seventh(root, s);
      return {
        prompt: `${a}: write it.`,
        answer: { kind: "notes", notes: ns, labels: LABELS },
        why: buildWhy(root, s, ns),
        label: a,
        answerText: said(ns),
        sound: stackUp(ns, 55),
      };
    }
    case "count": {
      // Exercise 2 and skill 5: the three gaps.
      const ns = notesOf(a);
      const gaps = [0, 1, 2].map((i) => keysBetween(ns[i], ns[i + 1]));
      return {
        prompt: `${said(ns)}: count the keys in between, bottom to top.`,
        answer: { kind: "seq", tokens: ["1", "2", "3", "4"], right: gaps.map(String), labels: ["1 to 3", "3 to 5", "5 to 7"] },
        why: (g) => {
          if (g.kind !== "seq") return "";
          if (g.values.every((v, i) => Number(v) === gaps[i] + 1)) return "One too many each time: count only the keys in between, not the two you play.";
          return "Start on the key just above the lower note and stop on the key just below the upper one.";
        },
        label: `Count ${said(ns)}`,
        sound: stackUp(ns, 55),
      };
    }
    case "kind": {
      // Exercise 2 and skill 5: name it from its gaps.
      const ns = notesOf(a);
      const gaps = [0, 1, 2].map((i) => keysBetween(ns[i], ns[i + 1]));
      const s = typeOfGaps(gaps)!;
      return {
        prompt: `${said(ns)}: which seventh?`,
        help: "Count the gaps, then match a recipe.",
        answer: { kind: "choice", options: SEVENTHS.map((x) => SEVENTH_NAME[x]), right: [SEVENTH_NAME[s]], cols: 2 },
        why: (g) => {
          if (g.kind !== "choice") return "";
          const t = SEVENTHS.find((x) => SEVENTH_NAME[x] === g.value)!;
          return `${g.value} is ${GAPS[t].join(" ")}. These gaps are ${gaps.join(" ")}.`;
        },
        label: `Name ${said(ns)}`,
        answerText: `${SEVENTH_NAME[s]}, ${symbolOf(ns[0], s)}`,
        sound: stackUp(ns, 55),
      };
    }
    case "recipe": {
      // Skill 1: the recipe in counts, then in degrees.
      const s = a as Seventh;
      if (b === "deg")
        return {
          prompt: `${SEVENTH_NAME[s]}: its degrees?`,
          answer: { kind: "seq", tokens: DEGREE_TOKENS, right: DEGREES[s], labels: LABELS },
          why: () => `Start from the major chord's 1 3 5 7 and lower what ${SEVENTH_NAME[s]} lowers. Its gaps, ${GAPS[s].join(" ")}, tell you which.`,
          label: `${SEVENTH_NAME[s]}, degrees`,
        };
      return {
        prompt: `${SEVENTH_NAME[s]}: its counts?`,
        help: "Keys in between, bottom to top.",
        answer: { kind: "seq", tokens: ["1", "2", "3", "4"], right: GAPS[s].map(String), labels: ["1 to 3", "3 to 5", "5 to 7"] },
        why: () => "Build it on C and count: three numbers, keys in between only.",
        label: `${SEVENTH_NAME[s]}, counts`,
      };
    }
    case "tell": {
      // Exercise 3 and skill 6: maj7 or dominant, from the top note.
      const root = sp(a);
      const s = b as Seventh;
      const ns = seventh(root, s);
      const ms = stackUp(ns, 48);
      const top = ms[0] + 12;
      const start = ms[0] >= 60 ? 60 : 48;
      return {
        prompt: "Which one: maj7 or dominant?",
        help: "The keyboard runs from the root to the root an octave up (green).",
        show: { keys: { start, octaves: 2, marks: { ...Object.fromEntries(ms.map((m) => [m, "tone"])), [top]: "root" } } },
        answer: { kind: "choice", options: [symbolOf(root, "maj7"), symbolOf(root, "dom7")], right: [symbolOf(root, s)], cols: 2 },
        why: () => `Look at the top note against the green root: one key below it is maj7, two keys below is dominant. Here it is ${top - ms[3] === 1 ? "one" : "two"}.`,
        label: `Quick tell, ${symbolOf(root, s)}`,
        sound: ms,
      };
    }
    case "sit": {
      // Exercise 4 and skill 7: four sittings.
      const { root, s } = parseSymbol(a);
      const ns = seventh(root, s);
      const rows = [0, 1, 2, 3].map((p) => [...ns.slice(p), ...ns.slice(0, p)]);
      const POS = ["root position", "first inversion", "second inversion", "third inversion"];
      return {
        prompt: `${a}, all four sittings.`,
        help: "Each row: the bottom note leaps to the top.",
        answer: { kind: "notes", notes: rows.flat(), labels: ["root", "root", "root", "root", "1st", "1st", "1st", "1st", "2nd", "2nd", "2nd", "2nd", "3rd", "3rd", "3rd", "3rd"], cols: 4 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 16) return "";
          const row = rows.findIndex((r, i) => !r.every((n, k) => sameNote(n, g.notes[i * 4 + k])));
          if (row < 0) return "";
          const mine = g.notes.slice(row * 4, row * 4 + 4);
          const rev = [...rows[row]].reverse();
          if (row > 0 && rows[(row + 2) % 4].every((n, k) => sameNote(n, mine[k])))
            return `Row ${row + 1}: move the lowest note up an octave, not the highest one down.`;
          if (rev.every((n, k) => sameNote(n, mine[k]))) return `Row ${row + 1} runs bottom to top, not top to bottom.`;
          if (row === 0) return `Row 1 is root position: spell ${a}, root on the bottom.`;
          return `Row ${row + 1}, ${POS[row]}: take the row above and move its lowest note up an octave.`;
        },
        label: `${a}, four sittings`,
        sound: stackUp(ns, 55),
      };
    }
    case "dimcount":
      return {
        prompt: "How many different diminished 7 chords does the piano have?",
        help: "Move Cdim7 up one key at a time until its keys come back.",
        answer: { kind: "number", n: 3, from: 1, to: 6 },
        why: (g) => (g.kind === "number" && g.n === 4 ? "Move it up once more and count again: the keys you get are Cdim7's own keys." : "All four gaps are 2, so any note can be the root. Cdim7, C♯dim7, Ddim7, then the keys repeat."),
        label: "How many dim7 chords",
      };
    case "dimsame":
      return {
        prompt: "The keys of Cdim7 also make which three dim7 chords?",
        help: "Any of its notes can be the root. Name the roots: either name of a key is right.",
        answer: { kind: "notes", notes: notesOf("E♭-G♭-A"), labels: ["dim7", "dim7", "dim7"], anyName: true, anyOrder: true },
        why: () => "Cdim7 is C E♭ G♭ and the A. Each of the other three notes is a root too.",
        label: "Cdim7's other names",
        answerText: "E♭ (or D♯), G♭ (or F♯) and A",
        sound: [60, 63, 66, 69],
      };
    case "lean": {
      // X3: where a dominant 7 leans: a fifth below.
      const root = sp(a);
      const home = spellAbove(root, 3, 5);
      return {
        prompt: `${noteName(root)}7 leans to which chord?`,
        help: "One stop backwards on the circle of fifths.",
        answer: { kind: "notes", notes: [home] },
        why: (g) => {
          const x = g.kind === "notes" && g.notes.length === 1 ? g.notes[0] : null;
          if (x && pc(x) === pc(spellAbove(root, 4, 7))) return `That is a fifth up. A dominant 7 leans a fifth down: ${noteName(root)} is the 5 of ${noteName(home)}.`;
          return `Count down a fifth from ${noteName(root)}, or up a fourth. ${noteName(root)}7 leans to the chord whose 5 is ${noteName(root)}.`;
        },
        label: `${noteName(root)}7 leans to`,
        sound: [...stackUp(seventh(root, "dom7"), 55), ...stackUp([home], 48)],
      };
    }
  }
  throw new Error(`T08: unknown item ${id}`);
}

const ROOTS = ["C", "D", "E", "F", "G", "A", "B", "B♭", "E♭", "A♭", "F♯", "D♭"];
const buildPool = ROOTS.flatMap((r) => SEVENTHS.map((s) => [r, s] as const))
  .filter(([r, s]) => !hasDoubleAccidental(seventh(sp(r), s)))
  .map(([r, s]) => `sev:${r}:${s}`);
const countPool = ROOTS.flatMap((r) => SEVENTHS.map((s) => seventh(sp(r), s)))
  .filter((ns) => !hasDoubleAccidental(ns))
  .map((ns) => ns.map(noteName).join("-"));
const ex2 = ["B♭-D-F-A", "E♭-G-B♭-D♭", "F♯-A-C♯-E", "G-B♭-D♭-F"];
const both = (ns: string) => [`count:${ns}`, `kind:${ns}`];

export const T08: Chapter = {
  id: "t08",
  code: "T08",
  title: "Seventh Chords",
  pages: "book pages 84 to 90",
  steps: [
    {
      name: "1 Build all five",
      blurb: "Major 7, dominant 7, minor 7, half-diminished and diminished 7 on A and on E.",
      sheet: ["A", "E"].flatMap((r) => SEVENTHS.map((s) => `sev:${r}:${s}`)),
      pool: buildPool,
      perRound: 8,
    },
    {
      name: "2 Count it, name it",
      blurb: "Three counts, then the seventh's name.",
      sheet: ex2.flatMap(both),
      pool: countPool.flatMap(both),
      perRound: 8,
    },
    {
      name: "3 The quick tell: maj7 or dominant",
      blurb: "Read the top note: how far below the octave?",
      sheet: ["tell:F:maj7", "tell:D:dom7", "tell:G:maj7"],
      pool: ROOTS.flatMap((r) => [`tell:${r}:maj7`, `tell:${r}:dom7`]),
      perRound: 8,
    },
    {
      name: "4 Four sittings",
      blurb: "F7 and Gmaj7, the bottom note leaping each time.",
      sheet: ["sit:F7", "sit:Gmaj7"],
      pool: ["C7", "F7", "G7", "D7", "A7", "B♭7", "Cmaj7", "Fmaj7", "Gmaj7", "Dm7", "Am7", "Em7"].map((s) => `sit:${s}`),
      perRound: 2,
    },
    {
      name: "X1 Every other letter, even here",
      blurb: "Extra credit: six sevenths where the letters matter.",
      sheet: ["Gdim7", "Fø", "Ddim7", "E♭maj7", "A♭7", "F♯ø"].map((s) => `sym:${s}`),
      pool: ["Gdim7", "Fø", "Ddim7", "E♭maj7", "A♭7", "F♯ø", "Bdim7", "Edim7", "C♯ø", "D♭maj7", "G♭7", "B♭ø", "Fdim7", "A♭m7"].filter((s) => !hasDoubleAccidental(seventh(parseSymbol(s).root, parseSymbol(s).s))).map((s) => `sym:${s}`),
      perRound: 6,
    },
    {
      name: "X2 Only three diminished 7 chords",
      blurb: "Extra credit: how many, and Cdim7's other names.",
      sheet: ["dimcount", "dimsame"],
    },
    {
      name: "X3 Where a dominant 7 leans",
      blurb: "Extra credit: one stop backwards on the circle.",
      sheet: ["lean:D", "lean:B♭", "lean:F", "lean:A"],
      pool: ["C", "D", "E", "F", "G", "A", "B", "B♭", "E♭", "A♭"].map((r) => `lean:${r}`),
      perRound: 6,
    },
  ],
  skills: {
    A: [
      ...SEVENTHS.flatMap((s) => [`recipe:${s}:deg`, `recipe:${s}:count`]),
      ...["Fmaj7", "D7", "A-7", "GM7"].map((s) => `sym:${s}`),
      ...["Bø", "E°7", "Aø", "Adim7"].map((s) => `sym:${s}`),
      ...["Gmaj7", "D7", "Em7", "Bø"].map((s) => `sym:${s}`),
      ...["G-B-D-F", "D-F-A-C", "A-C-E♭-G♭", "E-G♯-B-D♯"].flatMap(both),
      ...["C:maj7", "F:dom7", "D:maj7", "A:dom7", "G:maj7", "E:dom7"].map((x) => `tell:${x}`),
      "sit:C7", "sit:F7",
    ],
    B: [
      ...[...SEVENTHS].reverse().flatMap((s) => [`recipe:${s}:deg`, `recipe:${s}:count`]),
      ...["B♭maj7", "E7", "Dm7", "C△"].map((s) => `sym:${s}`),
      ...["Eø", "B°7", "Dm7♭5", "C♯dim7"].map((s) => `sym:${s}`),
      ...["Fmaj7", "A7", "Dm7", "Eø"].map((s) => `sym:${s}`),
      ...["C-E-G-B", "E-G-B♭-D", "A-C♯-E-G", "B-D-F♯-A"].flatMap(both),
      ...["G:dom7", "F:maj7", "B♭:dom7", "A:maj7", "D:dom7", "E:maj7"].map((x) => `tell:${x}`),
      "sit:G7", "sit:D7",
    ],
  },
  atLesson:
    "Skill 1 is said aloud, skills 2 and 3 are played from the symbol, skill 6 is told from chords I play and skill 7 is played; here you write them. Exercise 5 and X4 (the ear drill, a run seen on its screen) are checked in the lesson.",
  item,
};
