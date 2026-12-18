import { mod12, noteName, pc, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { sp, stackUp } from "./common";
import { PLAIN } from "./t18";

/** Pentatonics over Chords (T28), book pages 252 to 258. Answers: Skills Check Key pages 65 and 66. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const plainPc = (x: number) => sp(PLAIN[mod12(x)]);
/** The major pentatonic: 1 2 3 5 6. */
const pent = (r: Spelled) => [r, spellAbove(r, 1, 2), spellAbove(r, 2, 4), spellAbove(r, 4, 7), spellAbove(r, 5, 9)];
/** The minor pentatonic: 1 flat 3 4 5 flat 7. */
const minorPent = (r: Spelled) => [r, spellAbove(r, 2, 3), spellAbove(r, 3, 5), spellAbove(r, 4, 7), spellAbove(r, 6, 10)];

type Chord = "maj7" | "m7" | "7" | "7alt";
const sym = (r: Spelled, c: Chord) => `${noteName(r)}${c}`;
/** The degree a note is over a chord, as a token: 2/9, 4/11 and 6/13 are one key each. */
function degree(d: number, c: Chord): string {
  const alt = c === "7alt";
  return (
    [
      "1",
      "♭9",
      alt ? "?" : "2/9",
      c === "m7" ? "♭3" : alt ? "♯9" : "?",
      c === "m7" ? "?" : "3",
      alt ? "?" : "4/11",
      "♯11",
      alt ? "?" : "5",
      "♭13",
      alt ? "?" : "6/13",
      c === "maj7" ? "?" : "♭7",
      c === "maj7" ? "7" : "?",
    ][mod12(d)] ?? "?"
  );
}
const TOKENS: Record<Chord, string[]> = {
  maj7: ["1", "2/9", "3", "4/11", "♯11", "5", "6/13", "7"],
  m7: ["1", "2/9", "♭3", "4/11", "5", "6/13", "♭7"],
  "7": ["1", "2/9", "3", "4/11", "5", "6/13", "♭7"],
  "7alt": ["1", "♭9", "♯9", "3", "♯11", "♭13", "♭7"],
};

/** Over maj7: on the root, the 5th, the 2nd. */
type On = "root" | "5th" | "2nd";
const ON: Record<On, [number, number]> = { root: [0, 0], "5th": [4, 7], "2nd": [1, 2] };
const onRoot = (r: Spelled, on: On) => spellAbove(r, ...ON[on]);
const ON_COLOR: Record<On, string> = { root: "plain", "5th": "with 7 and 9", "2nd": "with the sharp 11" };

/** The first choice: flat 3 for m7, root for 7, a tritone away for 7alt, root for maj7. */
const safeRoot = (r: Spelled, c: Chord) => (c === "m7" ? spellAbove(r, 2, 3) : c === "7alt" ? plainPc(pc(r) + 6) : r);
const SAFE_RULE: Record<Chord, string> = { m7: "the flat 3", "7": "the root", "7alt": "a tritone away", maj7: "the root" };

type Hear = "major" | "pent" | "dorian";
const HEAR: Record<Hear, { semis: number[]; name: string }> = {
  major: { semis: [0, 2, 4, 5, 7, 9, 11, 12], name: "major" },
  pent: { semis: [0, 2, 4, 7, 9, 12], name: "pentatonic" },
  dorian: { semis: [0, 2, 3, 5, 7, 9, 10, 12], name: "Dorian" },
};

function item(id: string): BookItem {
  const [kind, a, b, c] = id.split(":");
  switch (kind) {
    case "pent": {
      // Exercise 1, skill 2, page 1: one of the three pentatonics over a maj7.
      const r = sp(a);
      const on = b as On;
      const p = onRoot(r, on);
      const ns = pent(p);
      return {
        prompt: `${noteName(r)}maj7, the pentatonic on the ${on === "root" ? "root" : on}: its five notes.`,
        help: "A major pentatonic: 1, 2, 3, 5, 6 of its own major scale.",
        answer: { kind: "notes", notes: ns },
        why: (g) =>
          g.kind === "notes" && g.notes.length && pc(g.notes[0]) === mod12(pc(r) + 5)
            ? `The pentatonic on the 4th carries ${noteName(spellAbove(r, 3, 5))}, the note that fights a maj7. The three are on the root, the 5th and the 2nd.`
            : `On ${noteName(p)}: ${said(ns)}, ${ON_COLOR[on]}.`,
        label: `${noteName(r)}maj7: on the ${on}`,
        answerText: `${noteName(p)}: ${said(ns)}`,
        sound: stackUp(ns, 60),
      };
    }
    case "roots3": {
      // Skill 1: the three pentatonics for a maj7, by their roots.
      const r = sp(a);
      const ns = (["root", "5th", "2nd"] as On[]).map((on) => onRoot(r, on));
      return {
        prompt: `${noteName(r)}maj7: the roots of its three pentatonics.`,
        help: "On the root, the 5th and the 2nd. Either name of a key is fine.",
        answer: { kind: "notes", notes: ns, labels: ["root", "5th", "2nd"], anyName: true },
        why: () => `${noteName(r)}, a 5th up ${noteName(ns[1])}, a whole step up ${noteName(ns[2])}: each a 5th above the last.`,
        label: `${noteName(r)}maj7: the three`,
        answerText: said(ns),
      };
    }
    case "safe": {
      // Exercise 2, skill 3: the first-choice pentatonic.
      const r = sp(a);
      const ch = b as Chord;
      const p = safeRoot(r, ch);
      return {
        prompt: `${sym(r, ch)}: the first-choice pentatonic. Write its root.`,
        help: "Flat 3 for m7, root for 7, a tritone away for 7alt, root for maj7. Either name of a key is fine.",
        answer: { kind: "notes", notes: [p], anyName: true },
        why: (g) =>
          g.kind === "notes" && g.notes.length && ch === "7alt" && pc(g.notes[0]) === pc(r)
            ? `On ${noteName(r)} it has the plain 5th and 9th. ${sym(r, ch)} wants the bends: ${noteName(p)} pentatonic, six half steps away.`
            : `${sym(r, ch)} takes the pentatonic on ${SAFE_RULE[ch]}: ${noteName(p)}, ${said(pent(p))}.`,
        label: `${sym(r, ch)}: the safe one`,
        answerText: `${noteName(p)} pentatonic`,
        sound: stackUp(pent(p), 60),
      };
    }
    case "color": {
      // Exercise 3, pages 1 and 2: the five notes as degrees of the chord.
      const p = sp(a);
      const r = sp(b);
      const ch = c as Chord;
      const ns = pent(p);
      const right = ns.map((n) => degree(pc(n) - pc(r), ch));
      return {
        prompt: `${noteName(p)} pentatonic (${said(ns)}) over ${sym(r, ch)}: what is each note?`,
        help: "2 and 9, 4 and 11, 6 and 13 are one key each.",
        answer: { kind: "seq", tokens: TOKENS[ch], right, labels: ns.map(noteName) },
        why: () => `Over ${noteName(r)}: ${ns.map((n, i) => `${noteName(n)} ${right[i]}`).join(", ")}.`,
        label: `${noteName(p)} over ${sym(r, ch)}`,
        answerText: right.join(", "),
        sound: [...stackUp([r], 43), ...stackUp(ns, 60)],
      };
    }
    case "out": {
      // Exercise 4, skill 5, page 3: the pentatonic a half step up.
      const p = sp(a);
      const minor = b === "m";
      const up = plainPc(pc(p) + 1);
      const ns = minor ? minorPent(up) : pent(up);
      return {
        prompt: `${noteName(p)}${minor ? " minor" : ""} pentatonic goes out: the ${minor ? "minor " : ""}pentatonic a half step up, its five notes.`,
        help: "Every note up one key. Either name of a key is fine.",
        answer: { kind: "notes", notes: ns, anyName: true },
        why: (g) =>
          g.kind === "notes" && g.notes.length && pc(g.notes[0]) === mod12(pc(p) + 2)
            ? "One key up, not two: the line steps out by a half step and comes home."
            : `${noteName(up)}${minor ? " minor" : ""} pentatonic: ${said(ns)}. Two beats out, then home on the beat.`,
        label: `${noteName(p)} out`,
        answerText: `${noteName(up)}${minor ? " minor" : ""} pentatonic, ${said(ns)}`,
        sound: stackUp(ns, 61),
      };
    }
    case "iivi": {
      // Skill 4, page 3's chart: a pentatonic for each chord of a ii V I.
      const home = sp(a);
      const ii = spellAbove(home, 1, 2);
      const v = spellAbove(home, 4, 7);
      const ns = [safeRoot(ii, "m7"), safeRoot(v, "7alt"), onRoot(home, "5th")];
      return {
        prompt: `${noteName(ii)}m7, ${noteName(v)}7, ${noteName(home)}maj7: the pentatonic for each, as on page 3. Write the roots.`,
        help: "The minor's safe one, the dominant played altered (a tritone away), the major's on the 5th. Either name of a key is fine.",
        answer: { kind: "notes", notes: ns, labels: [`${noteName(ii)}m7`, `${noteName(v)}7`, `${noteName(home)}maj7`], anyName: true },
        why: () => `${noteName(ns[0])} over ${noteName(ii)}m7 (its flat 3), ${noteName(ns[1])} over ${noteName(v)}7 (a tritone away), ${noteName(ns[2])} over ${noteName(home)}maj7 (its 5th).`,
        label: `The ii V I in ${noteName(home)}`,
        answerText: said(ns),
      };
    }
    case "blues": {
      // Skill 7, page 4: the pentatonics changing with the blues.
      const home = sp(a);
      const ns = [home, spellAbove(home, 3, 5), spellAbove(home, 4, 7)];
      return {
        prompt: `The ${noteName(home)} blues with the pentatonics changing: the one over each chord.`,
        help: "Over a 7 chord, the pentatonic on its root.",
        answer: { kind: "notes", notes: ns, labels: ns.map((n) => `${noteName(n)}7`) },
        why: () => `Each 7 chord takes the pentatonic on its own root: ${said(ns)}.`,
        label: `The ${noteName(home)} blues`,
        answerText: said(ns),
      };
    }
    case "thirds": {
      // X1: the pentatonic in 3rds.
      const p = sp(a);
      const ns = pent(p);
      const partners = ns.map((_, i) => ns[(i + 2) % 5]);
      return {
        prompt: `${noteName(p)} pentatonic in 3rds: ${said(ns)}, each paired with the note two places up the pentatonic. Write the partners.`,
        answer: { kind: "notes", notes: partners, labels: ns.map(noteName) },
        why: (g) =>
          g.kind === "notes" && g.notes.length > 1 && pc(g.notes[1]) === mod12(pc(ns[1]) + 3)
            ? `Stay inside the pentatonic: from ${noteName(ns[1])} skip ${noteName(ns[2])} and land on ${noteName(partners[1])}.`
            : `Skip one note of the pentatonic each time: ${ns.map((n, i) => `${noteName(n)} ${noteName(partners[i])}`).join(", ")}.`,
        label: `${noteName(p)} pentatonic in 3rds`,
        answerText: ns.map((n, i) => `${noteName(n)} ${noteName(partners[i])}`).join(", "),
      };
    }
    case "fours": {
      // X1: groups of four up the pentatonic.
      const p = sp(a);
      const k = Number(b);
      const ns = pent(p);
      const g4 = [0, 1, 2, 3].map((i) => ns[(k - 1 + i) % 5]);
      return {
        prompt: `${noteName(p)} pentatonic in groups of four, starting on each note in turn: group ${k}, from ${noteName(g4[0])}.`,
        answer: { kind: "notes", notes: g4 },
        why: () => `Four notes of the pentatonic in a row from ${noteName(g4[0])}: ${said(g4)}.`,
        label: `${noteName(p)} pentatonic, group ${k}`,
        answerText: said(g4),
      };
    }
    case "adds": {
      // X2: the pentatonic a 5th past the last one.
      const r = sp(a);
      const p = spellAbove(r, 5, 9);
      const sharp1 = spellAbove(r, 0, 1);
      return {
        prompt: `Over ${noteName(r)}maj7: ${noteName(r)}, then ${noteName(onRoot(r, "5th"))}, then ${noteName(onRoot(r, "2nd"))} pentatonic. One more 5th up, ${noteName(p)} pentatonic: which note does it add?`,
        answer: { kind: "notes", notes: [sharp1] },
        why: () => `${noteName(p)} pentatonic is ${said(pent(p))}. ${noteName(sharp1)}, the sharp 1, sits a half step above the root: it no longer fits.`,
        label: `${noteName(p)} pentatonic over ${noteName(r)}maj7`,
        answerText: noteName(sharp1),
        sound: [...stackUp([r], 43), ...stackUp(pent(p), 60)],
      };
    }
    case "minor": {
      // X3: the minor twin.
      const r = sp(a);
      const rel = spellAbove(r, 5, 9);
      const ns = minorPent(rel);
      return {
        prompt: `The minor twin of ${noteName(r)} pentatonic: ${noteName(rel)} minor pentatonic, its five notes.`,
        help: "The same five notes, from the 6th.",
        answer: { kind: "notes", notes: ns },
        why: () => `${noteName(rel)} minor pentatonic is ${said(ns)}: ${noteName(r)} pentatonic from its 6th.`,
        label: `${noteName(rel)} minor pentatonic`,
        answerText: said(ns),
        sound: stackUp(ns, 57),
      };
    }
    case "hear": {
      // Skill 6, exercise 5: major, pentatonic or Dorian.
      const r = sp(a);
      const k = b as Hear;
      const low = stackUp([r], 55)[0];
      return {
        prompt: "A scale, up. Major, pentatonic or Dorian?",
        show: { play: { midis: HEAR[k].semis.map((x) => low + x) } },
        answer: { kind: "choice", options: ["major", "pentatonic", "Dorian"], right: [HEAR[k].name], cols: 3 },
        why: () =>
          ({
            major: "Seven notes, with a major 3rd: major.",
            pent: "Five notes, with gaps of a minor 3rd: pentatonic.",
            dorian: "Seven notes, a minor 3rd and a major 6th: Dorian.",
          })[k],
        label: `Hear it: ${HEAR[k].name} on ${noteName(r)}`,
        answerText: HEAR[k].name,
      };
    }
  }
  throw new Error(`T28: unknown item ${id}`);
}

const MAJ = ["C", "F", "G", "B♭", "E♭", "A", "D", "E", "A♭"];
const ONS: On[] = ["root", "5th", "2nd"];
const three = (r: string) => ONS.map((on) => `pent:${r}:${on}`);

export const T28: Chapter = {
  id: "t28",
  code: "T28",
  title: "Pentatonics over Chords",
  pages: "book pages 252 to 258",
  steps: [
    {
      name: "The pages: three for a major chord, the minor and the dominant, in and out",
      blurb: "Page 1's C, G and D over Cmaj7, page 2's table, page 3's ii V I and the half step out.",
      sheet: [
        "color:C:C:maj7",
        "color:G:C:maj7",
        "color:D:C:maj7",
        "color:F:D:m7",
        "color:C:D:m7",
        "color:G:D:m7",
        "color:G:G:7",
        "color:F:G:7",
        "color:D♭:G:7alt",
        "iivi:C",
        "out:C",
      ],
      pool: [
        ...MAJ.flatMap(three),
        ...["F", "G", "B♭"].flatMap((r) => ONS.map((on) => `color:${noteName(onRoot(sp(r), on))}:${r}:maj7`)),
        ...["D", "G", "A", "E", "C"].flatMap((r) => [`safe:${r}:m7`, `safe:${r}:7`, `safe:${r}:7alt`]),
        ...["C", "F", "G", "B♭"].map((h) => `iivi:${h}`),
      ],
      perRound: 8,
    },
    {
      name: "1 Three for a major chord",
      blurb: "Fmaj7, Gmaj7, B♭maj7, E♭maj7 and Amaj7: on the root, the 5th, the 2nd.",
      sheet: ["F", "G", "B♭", "E♭", "A"].flatMap(three),
      pool: MAJ.flatMap(three),
      perRound: 6,
    },
    {
      name: "2 The safe one",
      blurb: "Six chords: the root of the first-choice pentatonic.",
      sheet: ["D:m7", "G:7alt", "A:m7", "C:7", "F:maj7", "E:7alt"].map((x) => `safe:${x}`),
      pool: ["C", "D", "E", "F", "G", "A", "B♭", "E♭"].flatMap((r) => (["m7", "7", "7alt", "maj7"] as Chord[]).map((ch) => `safe:${r}:${ch}`)),
      perRound: 8,
    },
    {
      name: "3 Name the color",
      blurb: "Four pentatonics over a maj7: the five notes as degrees.",
      sheet: ["color:G:C:maj7", "color:D:C:maj7", "color:C:F:maj7", "color:A:G:maj7"],
      pool: [
        ...["C", "F", "G", "B♭", "D"].flatMap((r) => ONS.map((on) => onRoot(sp(r), on)).map((p) => `color:${noteName(p)}:${r}:maj7`)),
        ...["D", "A", "G"].flatMap((r) => [[2, 3], [6, 10], [3, 5]].map(([l, x]) => `color:${noteName(spellAbove(sp(r), l, x))}:${r}:m7`)),
      ],
      perRound: 4,
    },
    {
      name: "4 Out and back",
      blurb: "C, F, G and D pentatonic a half step up.",
      sheet: ["C", "F", "G", "D"].map((r) => `out:${r}`),
      pool: ["C", "D", "E♭", "F", "G", "A", "B♭"].map((r) => `out:${r}`),
      perRound: 4,
    },
    {
      name: "5 At the piano",
      blurb: "Written here, played in the lesson: C, G and D over Cmaj7, the ii V I, out and back, the blues, then the scales by ear.",
      sheet: [...three("C"), "iivi:C", "out:C:2", "blues:C", "hear:C:major", "hear:D:pent", "hear:E:dorian"],
      pool: [
        ...three("C"),
        ...["C", "F", "G", "B♭"].map((h) => `iivi:${h}`),
        ...["C", "F", "G", "B♭"].map((h) => `blues:${h}`),
        ...["C", "D", "E", "F", "G", "A"].flatMap((r) => (["major", "pent", "dorian"] as Hear[]).map((k) => `hear:${r}:${k}`)),
      ],
      perRound: 8,
    },
    {
      name: "X1 In thirds, and in fours",
      blurb: "Extra credit: C pentatonic in 3rds, then in groups of four.",
      sheet: ["thirds:C", "fours:C:1", "fours:C:2", "fours:C:3"],
      pool: [...["C", "F", "G", "D"].map((r) => `thirds:${r}`), ...["C", "F", "G"].flatMap((r) => [1, 2, 3, 4, 5].map((k) => `fours:${r}:${k}`))],
      perRound: 4,
    },
    {
      name: "X2 By fifths over one chord",
      blurb: "Extra credit: C, G, D over Cmaj7, then the A pentatonic and the note it adds.",
      sheet: ["pent:C:root:x2", "pent:C:5th:x2", "pent:C:2nd:x2", "adds:C"],
      pool: ["C", "F", "G"].map((r) => `adds:${r}`),
      perRound: 3,
    },
    {
      name: "X3 The minor twin",
      blurb: "Extra credit: A minor pentatonic, and its half step out.",
      sheet: ["minor:C", "out:A:m"],
      pool: [...["C", "F", "G", "D"].map((r) => `minor:${r}`), ...["A", "D", "E"].map((r) => `out:${r}:m`)],
      perRound: 3,
    },
  ],
  skills: {
    A: [
      ...["F", "G", "B♭", "D"].map((r) => `roots3:${r}`),
      ...three("C"),
      ...["D:m7", "G:7alt", "A:m7", "C:7", "F:maj7", "E:7alt"].map((x) => `safe:${x}`),
      "iivi:C",
      "out:C",
      ...["C:major", "D:pent", "E:dorian", "F:pent", "G:major", "A:dorian"].map((x) => `hear:${x}`),
      "blues:C",
    ],
    B: [
      ...["E♭", "A", "E", "A♭"].map((r) => `roots3:${r}`),
      ...three("F"),
      ...["G:m7", "C:7alt", "E:m7", "F:7", "B♭:maj7", "A:7alt"].map((x) => `safe:${x}`),
      "iivi:F",
      "out:F",
      ...["C:dorian", "D:pent", "E:major", "F:dorian", "G:pent", "A:major"].map((x) => `hear:${x}`),
      "blues:F",
    ],
  },
  atLesson:
    "Skills 2, 4, 5 and 7 are played in the lesson, in time; here you write the pentatonics. Skill 6 is heard here as in the lesson. Exercise 5 and Extra Credit are played in the lesson; X4 is a chorus with a friend, so it stays there.",
  item,
};
