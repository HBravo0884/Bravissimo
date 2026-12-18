import { noteName, pc, type Spelled } from "../music/triads";
import type { BookItem, Chapter, Given } from "./model";
import { isBlack, MAJOR_SEMIS, MINOR_SEMIS, scaleFrom, sp, stackUp } from "./common";

/** Scale and Arpeggio Fingerings (TE1), book pages 267 to 277. Answers: Skills Check Key pages 67 and 68. */

type Hand = "lh" | "rh";
type Pair = [string, string];
/** One key's strings as the tables print them: left hand, right hand. A space is a new hand position. */
interface Strings {
  one: Pair;
  two: Pair;
}

const C_SHAPE: Strings = { one: ["5432 1 321", "123 1 2345"], two: ["5432 1 32 1 432 1 321", "123 1 234 1 23 1 2345"] };
const B_SHAPE: Strings = { one: ["432 1 4321", "123 1 2345"], two: ["432 1 432 1 32 1 4321", "123 1 234 1 23 1 2345"] };
const F_SHAPE: Strings = { one: ["5432 1 321", "1234 1 234"], two: ["5432 1 32 1 432 1 321", "1234 1 23 1 234 1 234"] };
const FLAT_LH = { one: "32 1 432 1 2", two: "32 1 432 1 32 1 432 1 2" };
const BLACK_MINOR_RH = { one: "23 1 23 1 23", two: "23 1 23 1 234 1 23 1 23" };

/** Pages 2 to 5: the twelve majors, and the twelve harmonic minors read from Hanon 39 (a minor key ends in m). */
const SCALES: Record<string, Strings> = {
  C: C_SHAPE,
  G: C_SHAPE,
  D: C_SHAPE,
  A: C_SHAPE,
  E: C_SHAPE,
  B: B_SHAPE,
  F: F_SHAPE,
  "B♭": { one: [FLAT_LH.one, "2 1 23 1 234"], two: [FLAT_LH.two, "2 1 23 1 234 1 23 1 234"] },
  "E♭": { one: [FLAT_LH.one, "2 1 234 1 23"], two: [FLAT_LH.two, "2 1 234 1 23 1 234 1 23"] },
  "A♭": { one: [FLAT_LH.one, "23 1 23 1 23"], two: [FLAT_LH.two, "23 1 23 1 234 1 23 1 23"] },
  "D♭": { one: [FLAT_LH.one, "23 1 234 1 2"], two: [FLAT_LH.two, "23 1 234 1 23 1 234 1 2"] },
  "G♭": { one: ["432 1 32 1 2", "234 1 23 1 2"], two: ["432 1 32 1 432 1 32 1 2", "234 1 23 1 234 1 23 1 2"] },
  Am: C_SHAPE,
  Em: C_SHAPE,
  Bm: B_SHAPE,
  "F♯m": { one: ["432 1 32 1 2", BLACK_MINOR_RH.one], two: ["432 1 32 1 432 1 32 1 2", BLACK_MINOR_RH.two] },
  "C♯m": { one: [FLAT_LH.one, BLACK_MINOR_RH.one], two: [FLAT_LH.two, BLACK_MINOR_RH.two] },
  "G♯m": { one: [FLAT_LH.one, BLACK_MINOR_RH.one], two: [FLAT_LH.two, BLACK_MINOR_RH.two] },
  Dm: C_SHAPE,
  Gm: C_SHAPE,
  Cm: C_SHAPE,
  Fm: F_SHAPE,
  "B♭m": { one: ["2 1 32 1 432", "2 1 23 1 234"], two: ["2 1 32 1 432 1 32 1 432", "2 1 23 1 234 1 23 1 234"] },
  "E♭m": { one: ["2 1 432 1 32", "2 1 234 1 23"], two: ["2 1 432 1 32 1 432 1 32", "2 1 234 1 23 1 234 1 23"] },
};

const ARP_C: Strings = { one: ["5 4 2 1", "1 2 3 5"], two: ["5 4 2 1 4 2 1", "1 2 3 1 2 3 5"] };
const ARP_D: Strings = { one: ["5 3 2 1", "1 2 3 5"], two: ["5 3 2 1 3 2 1", "1 2 3 1 2 3 5"] };
const ARP_AB: Strings = { one: ["3 1 4 2", "2 1 2 4"], two: ["3 1 4 2 1 4 2", "2 1 2 4 1 2 4"] };
/** Pages 6 and 7: the arpeggios, majors and minors (Hanon 41). */
const ARPS: Record<string, Strings> = {
  C: ARP_C,
  G: ARP_C,
  F: ARP_C,
  D: ARP_D,
  A: ARP_D,
  E: ARP_D,
  B: ARP_D,
  "G♭": ARP_D,
  "B♭": { one: ["3 2 1 3", "2 1 2 4"], two: ["3 2 1 3 2 1 3", "2 1 2 4 1 2 4"] },
  "E♭": ARP_AB,
  "A♭": ARP_AB,
  "D♭": { one: ["2 1 4 2", "2 1 2 4"], two: ["2 1 4 2 1 4 2", "2 1 2 4 1 2 4"] },
  Am: ARP_C,
  Em: ARP_C,
  Bm: ARP_C,
  Dm: ARP_C,
  Gm: ARP_C,
  Cm: ARP_C,
  Fm: ARP_C,
  "E♭m": ARP_C,
  "F♯m": ARP_AB,
  "C♯m": ARP_AB,
  "G♯m": ARP_AB,
  "B♭m": { one: ["3 2 1 3", "2 3 1 2"], two: ["3 2 1 3 2 1 3", "2 3 1 2 3 1 2"] },
};

export const MAJORS = ["C", "G", "D", "A", "E", "B", "F", "B♭", "E♭", "A♭", "D♭", "G♭"];
export const MINORS = ["Am", "Em", "Bm", "F♯m", "C♯m", "G♯m", "Dm", "Gm", "Cm", "Fm", "B♭m", "E♭m"];
/** The major on the same key as each black-key minor (X2 compares them). */
const SAME_KEY: Record<string, string> = { "F♯m": "G♭", "C♯m": "D♭", "G♯m": "A♭" };

const FINGERS = ["1", "2", "3", "4", "5"];
const digits = (s: string) => s.replace(/\s+/g, "").split("");
const isMinor = (k: string) => k.endsWith("m");
const rootOf = (k: string) => sp(isMinor(k) ? k.slice(0, -1) : k);
const keyName = (k: string) => `${noteName(rootOf(k))} ${isMinor(k) ? "minor" : "major"}`;
const handName = (h: Hand) => (h === "lh" ? "left hand" : "right hand");
const handCap = (h: Hand) => (h === "lh" ? "Left hand" : "Right hand");
const ix = (h: Hand) => (h === "lh" ? 0 : 1);
const both = (ns: Spelled[]) => ns.map(noteName).join(" and ");

function scaleOf(k: string): Spelled[] {
  return scaleFrom(rootOf(k), isMinor(k) ? MINOR_SEMIS.harm : MAJOR_SEMIS);
}
/** The notes a run plays going up: one octave is 8 notes, two octaves 15. */
function runOf(k: string, octaves: 1 | 2): Spelled[] {
  const sc = scaleOf(k);
  return octaves === 1 ? [...sc, sc[0]] : [...sc, ...sc, sc[0]];
}
function arpOf(k: string, octaves: 1 | 2): Spelled[] {
  const sc = scaleOf(k);
  const t = [sc[0], sc[2], sc[4]];
  return octaves === 1 ? [...t, sc[0]] : [...t, ...t, sc[0]];
}
const stringOf = (k: string, h: Hand, octaves: 1 | 2) => SCALES[k][octaves === 1 ? "one" : "two"][ix(h)];
const arpString = (k: string, h: Hand, octaves: 1 | 2) => ARPS[k][octaves === 1 ? "one" : "two"][ix(h)];
/** Where the hand shifts: a thumb inside the run (not the first note, not the last). */
function pivotsOf(k: string, h: Hand): Spelled[] {
  const ds = digits(stringOf(k, h, 1));
  const run = runOf(k, 1);
  return ds.flatMap((d, i) => (d === "1" && i > 0 && i < ds.length - 1 ? [run[i]] : []));
}
function thumbsOf(k: string, h: Hand): Spelled[] {
  const ds = digits(stringOf(k, h, 1));
  const run = runOf(k, 1);
  const out: Spelled[] = [];
  ds.forEach((d, i) => d === "1" && !out.some((n) => pc(n) === pc(run[i])) && out.push(run[i]));
  return out;
}
/** X1: notes both thumbs play at the same moment, hands together, one octave up. */
function thumbsTogether(k: string): Spelled[] {
  const l = digits(stringOf(k, "lh", 1));
  const r = digits(stringOf(k, "rh", 1));
  const run = runOf(k, 1);
  return run.filter((_, i) => l[i] === "1" && r[i] === "1");
}
/** X2: which hand of a minor differs from the major on the same key. */
function changeOf(k: string): "the left hand" | "the right hand" | "both hands" | "neither" {
  const maj = SAME_KEY[k] ?? k.slice(0, -1);
  const [l, r] = [0, 1].map((i) => SCALES[k].one[i] !== SCALES[maj].one[i]);
  return l && r ? "both hands" : l ? "the left hand" : r ? "the right hand" : "neither";
}
/** Ex. 3: the top note of a one-octave run against the same note inside a two-octave run. */
const topPair = (k: string, h: Hand): Pair => [digits(stringOf(k, h, 1))[7], digits(stringOf(k, h, 2))[7]];
export const TOPS = [...MAJORS, ...MINORS].flatMap((k) => (["lh", "rh"] as Hand[]).filter((h) => topPair(k, h)[0] !== topPair(k, h)[1]).map((h) => `top:${h}:${k}`));

/** Keys with the run's notes dotted: one octave starts on the C at or below its first note. */
function keysFor(midis: number[]) {
  const start = midis[0] - (midis[0] % 12);
  const marks: Record<number, "root"> = { [midis[0]]: "root", [midis[midis.length - 1]]: "root" };
  return { start, octaves: 2, closeTop: true, labels: true, dots: midis, marks };
}
const lowest = (h: Hand) => (h === "lh" ? 48 : 60);

/** What a wrong row of fingers usually means. */
function rowWhy(right: string[], run: Spelled[], k: string, h: Hand, rule: string) {
  return (g: Given) => {
    if (g.kind !== "seq" || g.values.length !== right.length) return rule;
    if (h === "rh" && rootOf(k).letter === "F" && rootOf(k).acc === 0 && g.values.join("") === "12312345")
      return "That is C's right hand. F puts its 4th finger on B♭ before the thumb: 1 2 3 4, then 1 2 3 4.";
    const thumbOnBlack = g.values.findIndex((v, i) => v === "1" && isBlack(run[i]));
    if (thumbOnBlack >= 0)
      return `A thumb on ${noteName(run[thumbOnBlack])}, a black key: in a scale the thumb stays on white keys. ${rule}`;
    const i = g.values.findIndex((v, j) => v !== right[j]);
    return `${noteName(run[i])} takes ${right[i]}, not ${g.values[i]}. ${rule}`;
  };
}
function ruleFor(k: string, h: Hand): string {
  const s = stringOf(k, h, 1);
  if (s === "5432 1 321") return "Left hand: 5 4 3 2 1, then 3 crosses over: 3 2 1.";
  if (s === "123 1 2345") return "Right hand: 1 2 3, the thumb tucks under, then 1 2 3 4 5.";
  if (h === "rh" && !isMinor(k) && (rootOf(k).acc < 0 || k === "F")) return "In F and the flat keys the right thumb plays only C and F.";
  return `The table's row: ${s}.`;
}

function item(id: string): BookItem {
  const [kind, a, b, c] = id.split(":");
  const h = a as Hand;
  switch (kind) {
    case "read":
    case "string": {
      // Exercises 1, 3 and 5, skills 1 and 7: a scale's fingers under its notes.
      const k = b;
      const octaves = c === "2" ? 2 : 1;
      const run = runOf(k, octaves);
      const s = stringOf(k, h, octaves);
      const right = digits(s);
      const midis = stackUp(run, lowest(h));
      const words = octaves === 1 ? "one octave" : "two octaves";
      return {
        prompt:
          kind === "read"
            ? `${keyName(k)}, ${words}, ${handName(h)}: ${s}. Write each finger under its note.`
            : `${keyName(k)}, ${words}, ${handName(h)}, going up: the finger on each note, from memory.`,
        help: kind === "read" ? "A space in the string only marks a new hand position." : "In a scale the thumb never plays a black key.",
        show: octaves === 1 ? { keys: keysFor(midis) } : undefined,
        answer: { kind: "seq", tokens: FINGERS, right, labels: run.map(noteName) },
        why: rowWhy(right, run, k, h, kind === "read" ? `The string, one digit a note: ${s}.` : ruleFor(k, h)),
        label: `${keyName(k)}, ${handName(h)}${octaves === 2 ? ", two octaves" : ""}`,
        answerText: s,
        sound: midis,
      };
    }
    case "down": {
      // Exercise 1 and skill 4: going down is the string backwards.
      const k = b;
      const run = runOf(k, 1).reverse();
      const s = stringOf(k, h, 1);
      const right = digits(s).reverse();
      const midis = stackUp(runOf(k, 1), lowest(h)).reverse();
      return {
        prompt: `${keyName(k)} going down, ${handName(h)}, one octave: the finger on each note.`,
        help: "Read the string backwards.",
        show: { keys: keysFor([...midis].reverse()) },
        answer: { kind: "seq", tokens: FINGERS, right, labels: run.map(noteName) },
        why: rowWhy(right, run, k, h, `Up is ${s}; down is the same string backwards: ${right.join(" ")}.`),
        label: `${keyName(k)} down, ${handName(h)}`,
        sound: midis,
      };
    }
    case "pivot": {
      // Exercise 1 and skill 2: the thumb inside the run, where the hand shifts.
      const k = b;
      const ps = pivotsOf(k, h);
      const run = runOf(k, 1);
      const s = stringOf(k, h, 1);
      const moves = ps.map((p) => {
        const i = run.findIndex((n, j) => j > 0 && pc(n) === pc(p));
        return h === "rh" ? `the thumb passes under to ${noteName(p)}` : `the thumb plays ${noteName(p)} and ${digits(s)[i + 1]} crosses over to ${noteName(run[i + 1])}`;
      });
      return {
        prompt: `${keyName(k)}, ${handName(h)}, one octave up: ${s}. ${ps.length > 1 ? "Where does the hand shift? Both notes." : "Where does the hand shift?"}`,
        help: "The pivot is a 1 inside the run, not the first note or the last.",
        show: { keys: keysFor(stackUp(run, lowest(h))) },
        answer: { kind: "notes", notes: ps, anyOrder: true, anyName: true },
        why: () => `${handCap(h)}: ${moves.join("; ")}.`,
        label: `${keyName(k)} pivot, ${handName(h)}`,
        answerText: both(ps),
      };
    }
    case "thumb": {
      // Exercise 2 and skill 3: the right thumb in F and the flat keys.
      const k = a;
      const ts = thumbsOf(k, "rh");
      return {
        prompt: `${keyName(k)}, right hand, one octave up: which two notes does the thumb play?`,
        help: "In a scale the thumb never plays a black key.",
        answer: { kind: "notes", notes: ts, anyOrder: true, anyName: true },
        why: (g) => {
          const black = g.kind === "notes" ? g.notes.find(isBlack) : undefined;
          if (black) return `${noteName(black)} is a black key: no thumb there. The row is ${stringOf(k, "rh", 1)}.`;
          return `The row is ${stringOf(k, "rh", 1)}: the thumb plays ${both(ts)}.`;
        },
        label: `${keyName(k)}, the right thumb`,
        answerText: ts.some((n) => n.letter === "C" && n.acc === -1) ? `${both(ts)} (C♭ is the white key B)` : both(ts),
      };
    }
    case "letters":
      return {
        prompt: "B♭, E♭, A♭, D♭ and G♭ major, right hand: which two letters keep coming back under the thumb?",
        answer: { kind: "choice", options: ["C and F", "B and E", "F and B♭", "C and G"], right: ["C and F"], cols: 2 },
        why: () => "C and F, in every flat key. G♭ major has no C: its thumb plays C♭ instead, a white key.",
        label: "The two thumb letters",
      };
    case "first":
      // Exercise 3 and skill 5: where one octave and two part ways.
      return {
        prompt: `${keyName(b)}, ${handName(h)}: one octave ${digits(stringOf(b, h, 1)).join(" ")}; two octaves ${digits(stringOf(b, h, 2)).join(" ")}. Which note is the first that differs?`,
        help: "Count the notes from the bottom.",
        answer: { kind: "number", n: 8, from: 1, to: 10 },
        why: () => "The 8th note, the top of the first octave: a run that stops there closes the hand; a run that goes on starts a new position.",
        label: `${keyName(b)}, one octave or two`,
      };
    case "top": {
      // Exercise 3 and skill 5: the top note's finger when the run stops, and when it goes on.
      const k = b;
      const [stop, on] = topPair(k, h);
      const top = noteName(rootOf(k));
      return {
        prompt: `${keyName(k)}, ${handName(h)}: the ${top} an octave up. Which finger when the run stops there, and which when it goes on?`,
        answer: { kind: "seq", tokens: FINGERS, right: [stop, on], labels: ["stops", "goes on"] },
        why: () => `Stops: ${stop}, and the hand closes. Goes on: ${on}, the start of the next position.`,
        label: `${keyName(k)}, the top ${top}, ${handName(h)}`,
      };
    }
    case "arp":
    case "arp2": {
      // Exercise 4, skill 6 and X3: arpeggios have no single pattern.
      const k = b;
      const octaves = kind === "arp2" ? 2 : 1;
      const ns = arpOf(k, octaves);
      const s = arpString(k, h, octaves);
      const right = s.split(" ");
      const midis = stackUp(ns, lowest(h));
      const cShape = h === "lh" ? "5 4 2 1" : "1 2 3 5";
      return {
        prompt: `${keyName(k)} arpeggio, ${handName(h)}, ${octaves === 1 ? "one octave" : "two octaves"} up: the fingers.`,
        help: octaves === 1 ? "Look each key up: no one pattern fits every arpeggio." : "The thumb plays the root here, a black key.",
        show: octaves === 1 ? { keys: keysFor(midis) } : undefined,
        answer: { kind: "seq", tokens: FINGERS, right, labels: ns.map(noteName) },
        why: (g) =>
          g.kind === "seq" && octaves === 1 && g.values.join(" ") === cShape && s !== cShape
            ? `That is C's shape carried over. ${keyName(k)} takes ${s}.`
            : `${keyName(k)}, ${handName(h)}: ${s}.`,
        label: `${keyName(k)} arpeggio, ${handName(h)}${octaves === 2 ? ", two octaves" : ""}`,
        answerText: s,
        sound: midis,
      };
    }
    case "share":
      return {
        prompt: "Left hand arpeggios of G, D, F, A, B♭ and E♭ major: which two share C's shape, 5 4 2 1?",
        answer: { kind: "notes", notes: [sp("G"), sp("F")], anyOrder: true, labels: ["", ""] },
        why: () => "G and F. D and A put 3 where C puts 4; B♭ and E♭ start on 3.",
        label: "C's arpeggio shape",
        answerText: "G and F",
      };
    case "blackthumb":
      return {
        prompt: "Which major arpeggio puts a thumb on a black key?",
        answer: { kind: "choice", options: ["G♭ major", "D♭ major", "B♭ major", "E♭ major"], right: ["G♭ major"], cols: 2 },
        why: () => "G♭ major: G♭ B♭ D♭ are all black, so the thumb has one to play. In D♭, B♭ and E♭ the thumb finds a white key (F, D or F, G).",
        label: "The black-key thumb",
      };
    case "meet": {
      // X1: the thumbs together, hands together, one octave.
      const k = a;
      const run = runOf(k, 1);
      const together = thumbsTogether(k);
      const singles: Spelled[] = [];
      [...thumbsOf(k, "lh"), ...thumbsOf(k, "rh")].forEach((n) => !singles.some((x) => pc(x) === pc(n)) && singles.push(n));
      const rightText = together.length ? both(together) : "none";
      const options = ["none", ...singles.map(noteName)];
      if (singles.length >= 2) options.push(both(together.length === 2 ? together : singles.slice(0, 2)));
      if (!options.includes(rightText)) options.push(rightText);
      const l = digits(stringOf(k, "lh", 1));
      const r = digits(stringOf(k, "rh", 1));
      return {
        prompt: `${keyName(k)}, hands together, one octave up: where do both thumbs play the same note at the same moment?`,
        help: `Left hand ${stringOf(k, "lh", 1)}; right hand ${stringOf(k, "rh", 1)}.`,
        answer: { kind: "choice", options, right: [rightText], cols: 2 },
        why: (g) => {
          if (g.kind === "choice" && !together.length && g.value !== "none")
            return `Both thumbs touch ${g.value}, but not together: line the rows up note by note. ${run.map((n, i) => `${noteName(n)} ${l[i]}/${r[i]}`).join(", ")}.`;
          return `Note by note, left/right: ${run.map((n, i) => `${noteName(n)} ${l[i]}/${r[i]}`).join(", ")}.`;
        },
        label: `${keyName(k)}, the thumbs together`,
      };
    }
    case "change": {
      // X2: the minors whose fingers differ from the major on the same key.
      const k = a;
      const maj = SAME_KEY[k] ?? k.slice(0, -1);
      const right = changeOf(k);
      return {
        prompt: `${keyName(k)} against ${keyName(maj)}, the major on the same key: which hand changes?`,
        answer: { kind: "choice", options: ["the left hand", "the right hand", "both hands", "neither"], right: [right], cols: 2 },
        why: () => {
          const m = SCALES[k].one;
          const M = SCALES[maj].one;
          if (right === "neither") return `Neither: ${keyName(k)} uses ${keyName(maj)}'s fingers, ${m[0]} and ${m[1]}.`;
          return `Left hand ${m[0]} (major ${M[0]}); right hand ${m[1]} (major ${M[1]}).`;
        },
        label: `${keyName(k)}, the hand that changes`,
      };
    }
  }
  throw new Error(`te1: unknown item ${id}`);
}

const handKeys = (h: Hand) => MAJORS.map((k) => `${h}:${k}`);

export const TE1: Chapter = {
  id: "te1",
  code: "TE1",
  title: "Scale and Arpeggio Fingerings",
  pages: "267 to 277",
  steps: [
    {
      name: "1 Read the string",
      blurb: "G and F major, one octave: each finger under its note, the pivots, and G going down.",
      sheet: ["read:lh:G", "read:rh:G", "pivot:lh:G", "pivot:rh:G", "read:lh:F", "read:rh:F", "pivot:lh:F", "pivot:rh:F", "down:rh:G"],
      pool: [...handKeys("lh"), ...handKeys("rh")].flatMap((x) => [`read:${x}`, `pivot:${x}`, `down:${x}`]),
      perRound: 8,
    },
    {
      name: "2 Where the right thumb goes",
      blurb: "The flat keys: where the right thumb lands, and which two letters keep coming back.",
      sheet: ["thumb:B♭", "thumb:E♭", "thumb:A♭", "thumb:D♭", "thumb:G♭", "letters"],
      pool: ["F", "B♭", "E♭", "A♭", "D♭", "G♭", "B♭m", "E♭m"].map((k) => `thumb:${k}`),
      perRound: 5,
    },
    {
      name: "3 One octave or two",
      blurb: "C major, right hand, both ways: where they part. Then the top B♭ in the left hand.",
      sheet: ["read:rh:C", "read:rh:C:2", "first:rh:C", "top:lh:B♭"],
      pool: [...TOPS, ...["G", "F", "B♭", "E♭", "Am", "F♯m"].flatMap((k) => [`read:lh:${k}:2`, `read:rh:${k}:2`])],
      perRound: 4,
    },
    {
      name: "4 Arpeggios",
      blurb: "Six left hands, one octave: which share C's shape, and the one with a thumb on a black key.",
      sheet: ["arp:lh:G", "arp:lh:D", "arp:lh:F", "arp:lh:A", "arp:lh:B♭", "arp:lh:E♭", "share", "blackthumb"],
      pool: [...MAJORS, ...MINORS].flatMap((k) => [`arp:lh:${k}`, `arp:rh:${k}`]),
      perRound: 8,
    },
    {
      name: "5 At the piano",
      blurb: "Played in the lesson: your key's scale and arpeggio. Written here from memory, D major first.",
      sheet: ["string:rh:D", "string:lh:D", "arp:rh:D", "arp:lh:D:5"],
      pool: [...MAJORS, ...MINORS].flatMap((k) => [`string:lh:${k}`, `string:rh:${k}`, `arp:lh:${k}:5`, `arp:rh:${k}:5`]),
      perRound: 6,
    },
    {
      name: "X1 Where the thumbs meet",
      blurb: "Extra credit: hands together, the notes both thumbs play at once, or none.",
      sheet: ["C", "F", "B", "D♭", "G♭"].map((k) => `meet:${k}`),
      pool: MAJORS.map((k) => `meet:${k}`),
      perRound: 5,
    },
    {
      name: "X2 The minors that change",
      blurb: "Extra credit: F♯, C♯, B♭ and E♭ minor against their majors.",
      sheet: ["F♯m", "C♯m", "B♭m", "E♭m"].map((k) => `change:${k}`),
      pool: MINORS.map((k) => `change:${k}`),
      perRound: 4,
    },
    {
      name: "X3 A thumb on a black key",
      blurb: "Extra credit: G♭ major and E♭ minor arpeggios, two octaves, each hand.",
      sheet: ["arp2:lh:G♭", "arp2:rh:G♭", "arp2:lh:E♭m", "arp2:rh:E♭m"],
      pool: ["G♭", "E♭m", "C", "D", "B♭", "A♭", "F♯m", "B♭m"].flatMap((k) => [`arp2:lh:${k}`, `arp2:rh:${k}`]),
      perRound: 4,
    },
  ],
  skills: {
    A: [
      "read:rh:E♭",
      "read:lh:A",
      "pivot:rh:D",
      "pivot:lh:D",
      ...["B♭", "E♭", "A♭"].map((k) => `thumb:${k}`),
      "down:rh:C",
      "down:lh:C",
      "first:rh:C",
      "top:rh:C",
      ...["G", "D", "B♭"].map((k) => `arp:lh:${k}`),
      ...["F", "B", "D♭"].map((k) => `meet:${k}`),
      ...["F♯m", "C♯m", "B♭m", "E♭m"].map((k) => `change:${k}`),
    ],
    B: [
      "read:rh:A♭",
      "read:lh:E",
      "pivot:rh:D",
      "pivot:lh:D",
      ...["D♭", "F", "G♭"].map((k) => `thumb:${k}`),
      "down:rh:C",
      "down:lh:C",
      "first:rh:C",
      "top:rh:C",
      ...["F", "E", "E♭"].map((k) => `arp:lh:${k}`),
      ...["G♭", "A♭", "C"].map((k) => `meet:${k}`),
      ...["E♭m", "B♭m", "C♯m", "F♯m"].map((k) => `change:${k}`),
    ],
  },
  atLesson:
    "In the lesson you play skills 2, 4 and 5; here you write the pivots, the fingers going down and where one octave and two part. Skills 7 and 8, your key's scale and arpeggio from memory, are played; exercise 5 writes them here. X3 and X4 are played in the lesson; X3's two arpeggios are written here.",
  item,
};
