import { noteName, pc, sameNote, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { givenNote, intervalUp, sp } from "./common";

/** The Major Scale Pattern (T03), book pages 42 to 48. Answers: Skills Check Key pages 8 and 9. */

const WALK = ["2", "2", "1", "2", "2", "2", "1"];
const STEPS = ["M2", "M3", "P4", "P5", "M6", "M7"];

export function majorScale(root: Spelled): Spelled[] {
  return [root, ...STEPS.map((s) => intervalUp(root, s)), root];
}

const sharpsOf = (root: Spelled) => majorScale(root).slice(0, 7).filter((n) => n.acc > 0);
/** The newest sharp of a key is its 7th degree. */
const newest = (root: Spelled) => majorScale(root)[6];

const FINGERS: Record<string, { rh: string[]; lh: string[] }> = {
  C: { rh: ["1", "2", "3", "1", "2", "3", "4", "5"], lh: ["5", "4", "3", "2", "1", "3", "2", "1"] },
  B: { rh: ["1", "2", "3", "1", "2", "3", "4", "5"], lh: ["4", "3", "2", "1", "4", "3", "2", "1"] },
  F: { rh: ["1", "2", "3", "4", "1", "2", "3", "4"], lh: ["5", "4", "3", "2", "1", "3", "2", "1"] },
};
const fingersOf = (k: string) => FINGERS[k] ?? FINGERS.C;

/** Scale notes as MIDI, going up from the root at or above middle C. */
function scaleMidis(root: Spelled): number[] {
  const r = 60 + pc(root);
  const semis = [0, 2, 4, 5, 7, 9, 11, 12];
  return semis.map((s) => r + s);
}

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "walk":
      return {
        prompt: "The walk, from memory: the size of each move, 2 or 1.",
        help: "Count what each move covers on the keys, C to C.",
        answer: { kind: "seq", tokens: ["1", "2"], right: WALK, labels: ["1·2", "2·3", "3·4", "4·5", "5·6", "6·7", "7·8"] },
        why: () => "On the keys from C, E to F and B to C have no black key between: those two moves are the 1s.",
        label: "The walk",
        sound: scaleMidis(sp("C")),
      };
    case "short":
      return {
        prompt: "Where do the two short moves fall?",
        answer: { kind: "choice", options: ["3 to 4 and 7 to 8", "4 to 5 and 7 to 8", "2 to 3 and 6 to 7", "3 to 4 and 6 to 7"], right: ["3 to 4 and 7 to 8"], cols: 2 },
        why: () => "In C, the short moves are E to F and B to C: degrees 3 to 4 and 7 to 8.",
        label: "The short moves",
      };
    case "scale":
    case "walkit": {
      const root = sp(a);
      const sc = majorScale(root);
      return {
        prompt: kind === "walkit" ? `Walk ${noteName(root)} major up, note by note.` : `${noteName(root)} major: write it, 1 to 8.`,
        help: "2 2 1 2 2 2 1, every letter once.",
        answer: { kind: "notes", notes: sc, labels: ["1", "2", "3", "4", "5", "6", "7", "8"] },
        why: (g) => {
          if (g.kind !== "notes") return "";
          const i = g.notes.findIndex((n, k) => !sameNote(n, sc[k]));
          if (i < 0) return "";
          const got = g.notes[i];
          const want = sc[i];
          if (pc(got) === pc(want)) return `Every letter once: ${noteName(want)}, not ${noteName(got)}.`;
          if (i > 0) return `The move from ${i} to ${i + 1} is ${WALK[i - 1]}: from ${noteName(sc[i - 1])} it lands on ${noteName(want)}.`;
          return `Home is ${noteName(root)}.`;
        },
        label: `${noteName(root)} major`,
        sound: scaleMidis(root),
      };
    }
    case "home": {
      const from = sp(a);
      const to = intervalUp(from, "P5");
      return {
        prompt: `Up a fifth from ${noteName(from)}: the new home?`,
        help: "Each new home is up a fifth.",
        answer: { kind: "notes", notes: [to] },
        why: () => `Count up five letters, ${noteName(from)} being 1: the 5th note of ${noteName(from)} major.`,
        label: `A fifth up from ${noteName(from)}`,
      };
    }
    case "sharps": {
      const root = sp(a);
      const sh = sharpsOf(root);
      return {
        prompt: `${noteName(root)} major: all its sharps.`,
        help: "The old sharps stay; the walk raises one more note.",
        answer: { kind: "notes", notes: sh, anyOrder: true, labels: sh.map(() => "♯") },
        why: () => "Keep the sharps you already had: each new key keeps them and adds one.",
        label: `${noteName(root)} major's sharps`,
      };
    }
    case "newest": {
      const root = sp(a);
      const n = newest(root);
      return {
        prompt: `${noteName(root)} major: its newest sharp?`,
        answer: { kind: "notes", notes: [n] },
        why: (g) => {
          const x = givenNote(g);
          if (x && pc(x) === pc(n)) return `Every letter once: ${noteName(n)}.`;
          return "The newest sharp is the seventh: one note below home.";
        },
        label: `${noteName(root)} major's newest sharp`,
      };
    }
    case "degree":
      return {
        prompt: `${noteName(sp(a))} major's newest sharp falls on which degree?`,
        answer: { kind: "number", n: 7, from: 1, to: 8 },
        why: () => "The newest sharp is the seventh, every time.",
        label: "The newest sharp's degree",
      };
    case "finger": {
      const hand = a as "rh" | "lh";
      const root = sp(b);
      const sc = majorScale(root);
      const right = fingersOf(b)[hand];
      return {
        prompt: `${noteName(root)} major going up: the ${hand === "rh" ? "right" : "left"} hand's fingers.`,
        help: "The thumb never lands on a black key.",
        answer: { kind: "seq", tokens: ["1", "2", "3", "4", "5"], right, labels: sc.map(noteName) },
        why: () =>
          hand === "rh"
            ? "Right hand 1 2 3, thumb tucks under, then 1 2 3 4 5."
            : "Left hand 5 4 3 2 1, then 3 crosses over, 3 2 1.",
        label: `${noteName(root)} major, ${hand === "rh" ? "right" : "left"} hand`,
      };
    }
    case "tuck": {
      const hand = a as "rh" | "lh";
      const root = sp(b);
      const sc = majorScale(root);
      const pairAt = hand === "rh" ? [sc[2], sc[3]] : [sc[4], sc[5]];
      return {
        prompt: hand === "rh" ? `${noteName(root)} major, right hand: the thumb tucks under from which note to which?` : `${noteName(root)} major, left hand: 3 crosses over from which note to which?`,
        answer: { kind: "notes", notes: pairAt, labels: ["from", "to"] },
        why: () => (hand === "rh" ? "Right hand: after finger 3, on the 3rd note, the thumb tucks under to the 4th." : "Left hand: after the thumb, on the 5th note, 3 crosses over to the 6th."),
        label: `${noteName(root)} major, ${hand === "rh" ? "thumb under" : "3 over"}`,
      };
    }
    case "meet": {
      const root = sp(a);
      const sc = majorScale(root);
      return {
        prompt: `${noteName(root)} major, hands together: where do both 3rd fingers meet?`,
        help: "In C major they meet on E and A.",
        answer: { kind: "notes", notes: [sc[2], sc[5]], anyOrder: true },
        why: () => "Count from home as 1: one 3rd finger plays the 3rd note, the other the 6th.",
        label: `${noteName(root)} major, 3rd fingers`,
      };
    }
    case "wrong": {
      const root = sp(a);
      const deg = Number(b);
      const sc = majorScale(root);
      const ms = scaleMidis(root);
      const played = ms.map((m, i) => (i === deg - 1 || (deg === 1 && i === 7) ? m - 1 : m));
      const options = sc.slice(0, 7).map(noteName);
      return {
        prompt: `${noteName(root)} major, with one note wrong. Which note should it have been?`,
        help: "Listen as many times as you need.",
        show: { play: { midis: played, stagger: 0.35 } },
        answer: { kind: "choice", options, right: [noteName(sc[deg - 1])], cols: 3 },
        why: () => "Sing the walk along with it, 2 2 1 2 2 2 1: one note sank a half step.",
        label: `Wrong note in ${noteName(root)} major`,
        sound: ms,
      };
    }
  }
  throw new Error(`T03: unknown item ${id}`);
}

const KEYS = ["C", "G", "D", "A", "E", "B", "F"];

export const T03: Chapter = {
  id: "t03",
  code: "T03",
  title: "The Major Scale Pattern",
  pages: "book pages 42 to 48",
  steps: [
    { name: "1 The walk, from memory", blurb: "2 2 1 2 2 2 1, and where the short moves fall.", sheet: ["walk", "short"], perRound: 2 },
    { name: "2 Build it in letters", blurb: "G, D and A major.", sheet: ["scale:G", "scale:D", "scale:A"], pool: KEYS.map((k) => `scale:${k}`), perRound: 4 },
    {
      name: "3 The newest sharp is the seventh",
      blurb: "Each new home is up a fifth; the old sharps stay.",
      sheet: ["home:G", "sharps:D", "newest:D", "degree:D", "home:D", "sharps:A", "newest:A", "degree:A"],
      pool: ["G", "D", "A", "E", "B"].flatMap((k) => [`sharps:${k}`, `newest:${k}`]).concat(["C", "G", "D", "A", "E"].map((k) => `home:${k}`)),
    },
    { name: "4 Fingers on paper", blurb: "A major, each hand, and where the hand turns.", sheet: ["finger:rh:A", "finger:lh:A", "tuck:rh:A", "tuck:lh:A"], pool: ["C", "G", "D", "A", "E"].flatMap((k) => [`finger:rh:${k}`, `finger:lh:${k}`, `tuck:rh:${k}`, `tuck:lh:${k}`]), perRound: 6 },
    { name: "X1 Two more fifths: E and B", blurb: "Extra credit: the walk raises the new seventh.", sheet: ["scale:E", "newest:E", "scale:B", "newest:B"], perRound: 4 },
    { name: "X2 The walk makes a flat: F major", blurb: "Extra credit: every letter once, so B♭.", sheet: ["scale:F"], perRound: 1 },
    { name: "X4 Hands together", blurb: "Extra credit: where both 3rd fingers meet.", sheet: ["meet:G", "meet:D"], pool: KEYS.map((k) => `meet:${k}`), perRound: 4 },
  ],
  skills: {
    A: ["walk", "short", "scale:G", "scale:D", "scale:A", "newest:G", "newest:D", "newest:A", "degree:G", "walkit:G", "walkit:A", "walkit:D", "finger:rh:C", "finger:rh:A", "finger:lh:G", "finger:lh:D", "wrong:D:3", "wrong:G:7", "wrong:A:3"],
    B: ["walk", "short", "scale:A", "scale:G", "scale:D", "newest:A", "newest:G", "newest:D", "degree:A", "walkit:D", "walkit:G", "walkit:A", "finger:rh:A", "finger:rh:G", "finger:lh:D", "finger:lh:C", "wrong:A:7", "wrong:D:7", "wrong:G:6"],
  },
  atLesson: "Skills 4 to 6 are played at the piano, each hand alone, one octave up and down; X3 (two octaves) and X4 (hands together) too.",
  item,
};


