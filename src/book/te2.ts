import { noteName, sameNote, spellAbove, triad, type Quality, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { chordMidis, sp, stackUp } from "./common";
import { nearest } from "./t07";
import { seventh } from "./t08";

/** Left-Hand Patterns from a Chart (TE2), book pages 111 to 117. Answers: Skills Check Key pages 28 and 29. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const PATTERNS = ["Root", "Root and fifth", "Broken chord", "Waltz bass", "Stride", "Boogie"];
const DESCRIBED: Record<string, { text: string; right: string }> = {
  waltz: { text: "oom-pah-pah, in 3", right: "Waltz bass" },
  stride: { text: "root, chord, 5th below, chord", right: "Stride" },
  broken: { text: "low, high, middle, high", right: "Broken chord" },
  boogie: { text: "1 3 5 6 flat 7 6 5 3, eighths", right: "Boogie" },
  rf: { text: "two notes, no 3rd", right: "Root and fifth" },
  root: { text: "one note on beat 1, held", right: "Root" },
};

/** A chart symbol: C, Am, G7, Bm, F7. */
function parse(sym: string): { root: Spelled; q: Quality; seventh: boolean; notes: Spelled[] } {
  const m = /^([A-G][♯♭]?)(m?)(7?)$/.exec(sym);
  if (!m) throw new Error(`TE2: not a symbol ${sym}`);
  const root = sp(m[1]);
  const q: Quality = m[2] ? "min" : "maj";
  const sev = Boolean(m[3]);
  return { root, q, seventh: sev, notes: sev ? seventh(root, q === "min" ? "m7" : "dom7") : triad(root, q) };
}
/** The chord within the octave above the root: 3, 5, root. */
const above = (sym: string) => {
  const t = triad(parse(sym).root, parse(sym).q);
  return [t[1], t[2], t[0]];
};
/** The boogie figure: 1 3 5 6 ♭7 6 5 3. */
const boogie = (root: Spelled) => {
  const t = triad(root, "maj");
  const six = spellAbove(root, 5, 9);
  const f7 = spellAbove(root, 6, 10);
  return [t[0], t[1], t[2], six, f7, six, t[2], t[1]];
};
const chordList = (s: string) => s.split("-");

function item(id: string): BookItem {
  const [kind, a] = id.split(":");
  switch (kind) {
    case "sym": {
      // Exercise 1 and skill 1: root, fifth, chord.
      const c = parse(a);
      const fifth = c.notes[2];
      const ns = [c.root, fifth, ...c.notes];
      return {
        prompt: `${a}: the root, the fifth, then all the notes of the chord.`,
        answer: { kind: "notes", notes: ns, labels: ["root", "5th", ...c.notes.map(() => "chord")] },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== ns.length) return "";
          if (c.seventh && !sameNote(g.notes[ns.length - 1], c.notes[3])) return `A plain 7 in a symbol is the dominant's 7th: a whole step below the root's octave, ${noteName(c.notes[3])} in ${a}.`;
          return `The root is the letter. Count five letters up from it for the fifth. Then root, 3rd and 5th${c.seventh ? " and the 7th" : ""}, keeping the key's sharps and flats.`;
        },
        label: `Read ${a}`,
        answerText: `root ${noteName(c.root)}, fifth ${noteName(fifth)}, chord ${said(c.notes)}`,
        sound: stackUp(c.notes, 48),
      };
    }
    case "stride": {
      // Exercise 2 and skill 5: root, chord, fifth below, chord.
      const c = parse(a);
      const up = above(a);
      const ns = [c.root, ...up, c.notes[2], ...up];
      return {
        prompt: `Stride on ${a}: the notes on beats 1 to 4.`,
        help: "Root on 1, the chord just above it on 2, the fifth below on 3, the chord again on 4.",
        answer: { kind: "notes", notes: ns, labels: ["1", "2", "2", "2", "3", "4", "4", "4"] },
        why: () => `The chord on 2 and 4 sits in the octave above the root: ${said(up)}. Beat 3 is the fifth, ${noteName(c.notes[2])}, below.`,
        label: `Stride on ${a}`,
        sound: [...stackUp([c.root], 41), ...stackUp(up, 53)],
      };
    }
    case "waltz": {
      // Skill 4: root on 1, chord on 2 and 3.
      const c = parse(a);
      const up = above(a);
      return {
        prompt: `Waltz bass on ${a}, in 3: the root, then the chord on 2 and 3.`,
        answer: { kind: "notes", notes: [c.root, ...up], labels: ["1", "2 and 3", "2 and 3", "2 and 3"] },
        why: () => `Root alone on beat 1; on 2 and 3 the chord in the octave above it, ${said(up)}.`,
        label: `Waltz bass on ${a}`,
        sound: [...stackUp([c.root], 41), ...stackUp(up, 53)],
      };
    }
    case "rf": {
      // Skill 2: root and fifth around the loop.
      const syms = chordList(a);
      const ns = syms.flatMap((s) => [parse(s).root, parse(s).notes[2]]);
      return {
        prompt: `Root and fifth, around the loop ${syms.join(", ")}.`,
        answer: { kind: "notes", notes: ns, labels: syms.flatMap((s) => [s, s]) },
        why: () => "For each chord, its letter, then five letters up. No 3rd.",
        label: `Root and fifth, ${syms.join(" ")}`,
        sound: ns.map((n, i) => stackUp([n], i % 2 ? 48 : 41)[0]),
      };
    }
    case "broken": {
      // Skill 3: low, high, middle, high.
      const syms = chordList(a);
      const ns = syms.flatMap((s) => {
        const t = triad(parse(s).root, parse(s).q);
        return [t[0], t[2], t[1], t[2]];
      });
      return {
        prompt: `Broken chord, low, high, middle, high: ${syms.join(", ")}.`,
        answer: { kind: "notes", notes: ns, labels: syms.flatMap((s) => [s, s, s, s]), cols: 4 },
        why: () => "Low is the root, high the 5th, middle the 3rd, then the 5th again.",
        label: `Broken chord, ${syms.join(" ")}`,
        sound: syms.flatMap((s) => {
          const [r, t3, t5] = chordMidis(parse(s).root, parse(s).q, 41);
          return [r, t5, t3, t5];
        }),
      };
    }
    case "pattern": {
      // Exercise 3: which pattern a line describes.
      const d = DESCRIBED[a];
      return {
        prompt: `"${d.text}": which pattern?`,
        answer: { kind: "choice", options: PATTERNS, right: [d.right], cols: 2 },
        why: () =>
          a === "waltz" || a === "stride"
            ? "Count the beats. The waltz is in 3: root, then the chord twice. Stride is in 4, with the fifth below on beat 3."
            : "Root holds one note; root and fifth plays two; the broken chord goes low, high, middle, high; the boogie walks 1 3 5 6 ♭7 6 5 3.",
        label: `Pattern: ${d.text}`,
      };
    }
    case "boogie": {
      // Exercise 4, X4 and skill 6.
      const root = sp(a.replace("7", ""));
      const ns = boogie(root);
      return {
        prompt: `The boogie figure on ${a}.`,
        help: "On C: C E G A B♭ A G E. The chord, its 6th, the flat 7, and back.",
        answer: { kind: "notes", notes: ns, labels: ["1", "3", "5", "6", "♭7", "6", "5", "3"] },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length === 8 && !sameNote(g.notes[4], ns[4])) return `Note 5 of the figure sits a whole step below the octave: ${noteName(ns[4])} on ${noteName(root)}.`;
          return `Spell ${noteName(root)} major (${said(triad(root, "maj"))}), add its 6th, ${noteName(ns[3])}, and the flat 7, ${noteName(ns[4])}.`;
        },
        label: `Boogie on ${a}`,
        sound: stackUp([ns[0], ns[1], ns[2], ns[3], ns[4]], 41).flatMap((m, i, arr) => (i === 4 ? [m, arr[3], arr[2], arr[1]] : [m])),
      };
    }
    case "stay": {
      // X3: the hand stays put.
      const c = parse(a);
      const best = nearest(["C", "E", "G"].map(sp), c.root, c.q);
      return {
        prompt: `From C E G, turn ${a} so the hand barely moves. Lowest note first.`,
        help: "Keep what the chords share.",
        answer: { kind: "notes", notes: best.notes, labels: ["low", "middle", "top"] },
        why: () => `${a} is ${said(c.notes)}. Keep the note it shares with C E G and move the others the least.`,
        label: `${a}, hand stays put`,
        sound: best.midis,
      };
    }
    case "chord": {
      // X4: the loop in G.
      const c = parse(a);
      return {
        prompt: `${a}: its notes.`,
        answer: { kind: "notes", notes: c.notes, labels: ["root", "3", "5"] },
        why: () => `Root, 3rd and 5th of ${a}, with G major's F♯ where it falls.`,
        label: `Notes of ${a}`,
        sound: stackUp(c.notes, 55),
      };
    }
    case "hear": {
      // Skill 7: major, minor or dominant 7, by ear.
      const c = parse(a);
      const right = c.seventh ? "Dominant 7" : c.q === "min" ? "Minor" : "Major";
      return {
        prompt: "Listen. Which chord?",
        help: "Play it again as often as you like.",
        show: { play: { chords: [stackUp(c.notes, 55)] } },
        answer: { kind: "choice", options: ["Major", "Minor", "Dominant 7"], right: [right], cols: 3 },
        why: () => "Major is bright, minor darker; the dominant 7 has a fourth note that leans.",
        label: `Hear ${a}`,
        answerText: `${right} (${a})`,
      };
    }
  }
  throw new Error(`TE2: unknown item ${id}`);
}

const SYMS = ["C", "G", "F", "Am", "Dm", "G7", "D", "A", "Em", "Bm", "C7", "F7", "E", "B♭", "Gm", "D7", "A7", "E7"];

export const TE2: Chapter = {
  id: "te2",
  code: "TE2",
  title: "Left-Hand Patterns from a Chart",
  pages: "book pages 111 to 117",
  steps: [
    {
      name: "1 Read the symbol",
      blurb: "Root, fifth and the chord for G, F, Am, Dm and G7.",
      sheet: ["G", "F", "Am", "Dm", "G7"].map((s) => `sym:${s}`),
      pool: SYMS.map((s) => `sym:${s}`),
      perRound: 6,
    },
    {
      name: "2 Write the stride",
      blurb: "The loop bar by bar: Am, F and G.",
      sheet: ["Am", "F", "G"].map((s) => `stride:${s}`),
      pool: ["C", "Am", "F", "G", "Em", "D", "Dm"].map((s) => `stride:${s}`),
      perRound: 4,
    },
    {
      name: "3 Which pattern?",
      blurb: "Name the pattern each line describes.",
      sheet: ["waltz", "stride", "broken", "boogie", "rf", "root"].map((p) => `pattern:${p}`),
    },
    {
      name: "4 Move the boogie",
      blurb: "The figure on F and on G.",
      sheet: ["boogie:F", "boogie:G"],
      pool: ["C", "F", "G", "D", "A", "B♭"].map((r) => `boogie:${r}`),
      perRound: 3,
    },
    {
      name: "X3 The hand stays put",
      blurb: "Extra credit: F and G turned so the hand barely moves.",
      sheet: ["stay:F", "stay:G"],
      pool: ["stay:Am", "stay:F", "stay:G", "stay:Dm", "stay:Em"],
      perRound: 3,
    },
    {
      name: "X4 The loop in G",
      blurb: "Extra credit: G, E minor, C and D, then the boogie on G, C and D7.",
      sheet: ["chord:G", "chord:Em", "chord:C", "chord:D", "boogie:G", "boogie:C", "boogie:D7"],
    },
  ],
  skills: {
    A: [
      ...["C", "G", "F", "Am", "Dm", "G7"].map((s) => `sym:${s}`),
      "rf:C-Am-F-G",
      "broken:C-Am-F-G",
      ...["C", "Am", "F", "G"].map((s) => `waltz:${s}`),
      ...["C", "Am", "F", "G"].map((s) => `stride:${s}`),
      "boogie:C", "boogie:F", "boogie:G",
      ...["C", "Dm", "G7", "F", "Am", "C7"].map((s) => `hear:${s}`),
    ],
    B: [
      ...["D", "A", "Em", "Bm", "C7", "F7"].map((s) => `sym:${s}`),
      "rf:G-Em-C-D",
      "broken:F-Dm-B♭-C",
      ...["G", "Em", "C", "D"].map((s) => `waltz:${s}`),
      ...["G", "Em", "C", "D"].map((s) => `stride:${s}`),
      "boogie:G", "boogie:C", "boogie:D7",
      ...["G7", "Em", "C", "D7", "Am", "F"].map((s) => `hear:${s}`),
    ],
  },
  atLesson:
    "Skills 2 to 6 are played and judged on a steady beat, not on speed: slow with no stop passes. Here you write the notes each pattern plays. Exercise 5 and X1 to X4 at the piano are checked in the lesson.",
  item,
};
