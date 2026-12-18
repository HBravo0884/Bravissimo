import { midiAtOrAbove, mod12, noteName, pc, sameNote, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter, Given } from "./model";
import { majorOf, sp, stackUp } from "./common";

/** Pentatonic and Blues Scales (T14), book pages 104 to 110. Answers: Skills Check Key pages 26 and 27. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const notesOf = (s: string) => s.split("-").map(sp);
/** 1 2 3 5 6, then home. */
export const majorPent = (home: Spelled) => {
  const m = majorOf(home);
  return [m[0], m[1], m[2], m[4], m[5], home];
};
/** 1 ♭3 4 5 ♭7, then home. */
export const minorPent = (home: Spelled) => [home, spellAbove(home, 2, 3), spellAbove(home, 3, 5), spellAbove(home, 4, 7), spellAbove(home, 6, 10), home];
/** The minor pentatonic with the flat 5 between the 4 and the 5. */
export const bluesOf = (home: Spelled) => {
  const p = minorPent(home);
  return [p[0], p[1], p[2], spellAbove(home, 4, 6), p[3], p[4], home];
};
const majorBlues = (home: Spelled) => {
  const p = majorPent(home);
  return [p[0], p[1], spellAbove(home, 2, 3), p[2], p[3], p[4], home];
};
const twinOf = (major: Spelled) => majorOf(major)[5];
const SCALES = ["major pentatonic", "minor pentatonic", "blues"];
const RIFF = [0, 1, 2, 0, 1, 3, 2, 0, 1, 2, 1, 0];

function scaleWhy(right: Spelled[], what: string) {
  return (g: Given) => (g.kind === "notes" && g.notes.length === right.length ? what : "");
}

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "mpent": {
      // Exercise 1 and skill 1.
      const home = sp(a);
      const ns = majorPent(home);
      return {
        prompt: `${noteName(home)} major pentatonic: write it, home to home.`,
        answer: { kind: "notes", notes: ns, labels: ["1", "2", "3", "5", "6", "1"] },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 6) return "";
          const m = majorOf(home);
          if (g.notes.some((x) => sameNote(x, m[3]) || sameNote(x, m[6]))) return "Leave out the 4 and the 7: degrees 1 2 3 5 6, then home again.";
          return `The ${noteName(home)} major scale without its 4 and 7: keep its sharps and flats.`;
        },
        label: `${noteName(home)} major pentatonic`,
        sound: stackUp(ns, 60),
      };
    }
    case "twin": {
      // Exercise 1: the minor pentatonic of a major key's twin.
      const major = sp(a);
      const home = twinOf(major);
      const ns = minorPent(home);
      return {
        prompt: `${noteName(major)} major's twin, ${noteName(home)} minor: its minor pentatonic.`,
        help: "The same five notes as the major pentatonic, from the 6th.",
        answer: { kind: "notes", notes: ns, labels: ["1", "♭3", "4", "5", "♭7", "1"] },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length === 6 && sameNote(g.notes[0], major)) return `That starts on ${noteName(major)}. The twin starts on the major's 6th: ${noteName(home)}.`;
          return `Take ${noteName(major)} major pentatonic (${said(majorPent(major).slice(0, 5))}) and start it on ${noteName(home)}.`;
        },
        label: `${noteName(home)} minor pentatonic`,
        sound: stackUp(ns, 57),
      };
    }
    case "npent": {
      // Exercise 2 and skill 2: the minor pentatonic from its own home.
      const home = sp(a);
      const ns = minorPent(home);
      return {
        prompt: `${noteName(home)} minor pentatonic: write it, home to home.`,
        answer: { kind: "notes", notes: ns, labels: ["1", "♭3", "4", "5", "♭7", "1"] },
        why: scaleWhy(ns, `degrees 1, ♭3, 4, 5, ♭7 of ${noteName(home)}: the natural minor without its 2 and 6.`),
        label: `${noteName(home)} minor pentatonic`,
        sound: stackUp(ns, 57),
      };
    }
    case "twinof": {
      // Skill 2: the major a minor pentatonic comes from.
      const home = sp(a);
      const major = spellAbove(home, 2, 3);
      return {
        prompt: `${noteName(home)} minor pentatonic comes from which major?`,
        answer: { kind: "notes", notes: [major] },
        why: () => `The twin major is a minor 3rd higher than the minor home: 2 keys in between.`,
        label: `Major of ${noteName(home)} minor pentatonic`,
        answerText: `${noteName(major)} major`,
        sound: stackUp(majorPent(major), 60),
      };
    }
    case "blues": {
      // Exercise 2 and skill 3: the blues scale.
      const home = sp(a);
      const ns = bluesOf(home);
      return {
        prompt: `The blues scale on ${noteName(home)}: write it, home to home.`,
        help: "The minor pentatonic with the blue note added.",
        answer: { kind: "notes", notes: ns, labels: ["1", "♭3", "4", "♭5", "5", "♭7", "1"] },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 7) return "";
          if (pc(g.notes[3]) === pc(ns[3]) && !sameNote(g.notes[3], ns[3])) return `Right key, other name. The blue note is written with the 5th's letter, lowered: ${noteName(ns[3])}.`;
          return `The minor pentatonic (${said(minorPent(home))}) with the flat 5 slid in between the 4 and the 5.`;
        },
        label: `${noteName(home)} blues scale`,
        sound: stackUp(ns, 57),
      };
    }
    case "blue": {
      const home = sp(a);
      const blue = spellAbove(home, 4, 6);
      return {
        prompt: `The blue note in the ${noteName(home)} blues scale?`,
        answer: { kind: "notes", notes: [blue] },
        why: (g) => {
          const x = g.kind === "notes" && g.notes.length === 1 ? g.notes[0] : null;
          if (x && pc(x) === pc(blue)) return `Right key, other name. Write it with the 5th's letter, lowered: ${noteName(blue)}.`;
          return `The blue note is a half step under ${noteName(spellAbove(home, 4, 7))}, the 5 of ${noteName(home)}.`;
        },
        label: `Blue note in ${noteName(home)}`,
        sound: stackUp([home, blue], 57),
      };
    }
    case "which": {
      // Exercise 3: which scale is written.
      const ns = notesOf(a);
      const right = ns.length === 7 ? "blues" : mod12(pc(ns[1]) - pc(ns[0])) === 2 ? "major pentatonic" : "minor pentatonic";
      return {
        prompt: `${said(ns)}: which scale?`,
        answer: { kind: "choice", options: SCALES, right: [right], cols: 3 },
        why: () => "Count the notes first: a pentatonic is five and home again, the blues scale six and home, with two half steps in a row. Then the 2nd note: a whole step up is major, a minor 3rd up is minor.",
        label: `Which scale: ${said(ns)}`,
        sound: stackUp(ns, 57),
      };
    }
    case "hearscale": {
      // Skill 4: which scale, by ear.
      const home = sp(b);
      const ns = a === "blues" ? bluesOf(home) : a === "mpent" ? majorPent(home) : minorPent(home);
      const right = a === "blues" ? "blues" : a === "mpent" ? "major pentatonic" : "minor pentatonic";
      return {
        prompt: "Listen. Which scale?",
        help: "Play it again as often as you like.",
        show: { play: { midis: stackUp(ns, 57), stagger: 0.32 } },
        answer: { kind: "choice", options: SCALES, right: [right], cols: 3 },
        why: () => "The major pentatonic sounds open and bright; the minor pentatonic darker; the blues scale has the slide through the blue note.",
        label: `Hear it (${noteName(home)} ${right})`,
      };
    }
    case "black": {
      // Exercise 4 and skill 5: the black keys as G♭ major pentatonic and E♭ minor pentatonic.
      const minor = a === "min";
      const ns = minor ? minorPent(sp("E♭")) : majorPent(sp("G♭"));
      return {
        prompt: minor ? "The black keys as a minor pentatonic from E♭." : "The black keys as a major pentatonic from G♭.",
        help: "Sharps name the same keys: either name is right here.",
        answer: { kind: "notes", notes: ns, anyName: true, labels: minor ? ["1", "♭3", "4", "5", "♭7", "1"] : ["1", "2", "3", "5", "6", "1"] },
        why: () => `Only the five black keys, ${minor ? "from E♭" : "from G♭"} up, and home again.`,
        label: minor ? "Black keys from E♭" : "Black keys from G♭",
        answerText: said(ns),
        sound: stackUp(ns, minor ? 63 : 66),
      };
    }
    case "mblues": {
      // X1: the major blues scale.
      const home = sp(a);
      const ns = majorBlues(home);
      return {
        prompt: `The major blues scale on ${noteName(home)}.`,
        help: "The major pentatonic with the flat 3 slid in before the 3.",
        answer: { kind: "notes", notes: ns, labels: ["1", "2", "♭3", "3", "5", "6", "1"] },
        why: (g) => {
          if (g.kind === "notes" && g.notes.some((x) => pc(x) === pc(spellAbove(home, 4, 6)))) return "No flat 5 here: the major blues adds only the flat 3.";
          return `${noteName(home)} major pentatonic (${said(majorPent(home))}) with the flat 3 added before the 3.`;
        },
        label: `${noteName(home)} major blues`,
        sound: stackUp(ns, 57),
      };
    }
    case "rub":
      return {
        prompt: "The loop C, G, A minor, F under C major pentatonic: which chord rubs?",
        answer: { kind: "choice", options: ["C", "G", "A minor", "F"], right: ["F"], cols: 2 },
        why: () => "Look for a note of the scale one key from a chord note: E sits right under the F chord's F.",
        label: "The chord that rubs",
      };
    case "riff": {
      // X4: the riff in another blues scale.
      const home = sp(a);
      const deg = [home, spellAbove(home, 2, 3), spellAbove(home, 3, 5), spellAbove(home, 4, 6)];
      const ns = RIFF.map((i) => deg[i]);
      return {
        prompt: `The riff, moved to the ${noteName(home)} blues scale.`,
        help: "In G: G B♭ C, G B♭ D♭ C, G B♭ C B♭ G. It uses 1, ♭3, 4 and ♭5.",
        answer: { kind: "notes", notes: ns },
        why: () => `In ${noteName(home)}, 1 ♭3 4 ♭5 are ${said(deg)}. Put them in the riff's order.`,
        label: `The riff in ${noteName(home)}`,
        sound: RIFF.map((i) => midiAtOrAbove(home, 52) + [0, 3, 5, 6][i]),
      };
    }
  }
  throw new Error(`T14: unknown item ${id}`);
}

const EX3 = ["G-A-B-D-E-G", "E-G-A-B-D-E", "D-F-G-A♭-A-C-D", "F-G-A-C-D-F", "C-E♭-F-G♭-G-B♭-C", "B-D-E-F♯-A-B"];
const HOMES = ["C", "G", "F", "D", "A", "E", "B♭", "B"];
const whichPool = HOMES.flatMap((h) => [majorPent(sp(h)), minorPent(sp(h)), bluesOf(sp(h))].map((ns) => `which:${ns.map(noteName).join("-")}`));

export const T14: Chapter = {
  id: "t14",
  code: "T14",
  title: "Pentatonic and Blues Scales",
  pages: "book pages 104 to 110",
  steps: [
    {
      name: "1 Leave out the 4 and the 7",
      blurb: "The major pentatonic of G, F and D major, then the minor pentatonic of each twin.",
      sheet: ["G", "F", "D"].flatMap((k) => [`mpent:${k}`, `twin:${k}`]),
      pool: HOMES.flatMap((k) => [`mpent:${k}`, `twin:${k}`]),
      perRound: 6,
    },
    {
      name: "2 Add the blue note",
      blurb: "The minor pentatonic, the blues scale and the blue note on E, D and G.",
      sheet: ["E", "D", "G"].flatMap((h) => [`npent:${h}`, `blues:${h}`, `blue:${h}`]),
      pool: ["A", "E", "D", "G", "C", "B", "F"].flatMap((h) => [`npent:${h}`, `blues:${h}`, `blue:${h}`]),
      perRound: 6,
    },
    {
      name: "3 Which scale?",
      blurb: "Major pentatonic, minor pentatonic or blues.",
      sheet: EX3.map((n) => `which:${n}`),
      pool: whichPool,
      perRound: 8,
    },
    {
      name: "4 The black keys, named",
      blurb: "The five black keys from G♭ and from E♭.",
      sheet: ["black:maj", "black:min"],
    },
    {
      name: "X1 The major blues scale",
      blurb: "Extra credit: on F and on G.",
      sheet: ["mblues:F", "mblues:G"],
      pool: ["C", "F", "G", "D", "A", "B♭"].map((h) => `mblues:${h}`),
      perRound: 3,
    },
    {
      name: "X3 Over a loop",
      blurb: "Extra credit: the chord that rubs against C major pentatonic.",
      sheet: ["rub"],
    },
    {
      name: "X4 The riff, moved",
      blurb: "Extra credit: the riff in the A and E blues scales.",
      sheet: ["riff:A", "riff:E"],
      pool: ["A", "E", "D", "C", "B"].map((h) => `riff:${h}`),
      perRound: 2,
    },
  ],
  skills: {
    A: [
      "mpent:C", "mpent:G", "mpent:F",
      ...["A", "E", "D"].flatMap((h) => [`npent:${h}`, `twinof:${h}`]),
      ...["A", "C", "G"].flatMap((h) => [`blues:${h}`, `blue:${h}`]),
      "hearscale:mpent:G", "hearscale:blues:D", "hearscale:npent:E",
      "black:maj", "black:min",
    ],
    B: [
      "mpent:F", "mpent:C", "mpent:G",
      ...["D", "A", "E"].flatMap((h) => [`npent:${h}`, `twinof:${h}`]),
      ...["C", "G", "A"].flatMap((h) => [`blues:${h}`, `blue:${h}`]),
      "hearscale:blues:A", "hearscale:mpent:F", "hearscale:npent:B",
      "black:min", "black:maj",
    ],
  },
  atLesson:
    "Skills 1 to 3 are said aloud, skill 4 is played in the room and skill 5 over my bass; here you write and hear them. Skills 6 and 7 (a chorus over the twelve bars, and saying a phrase again) are judged on shape at the piano, as are exercise 5 and X1 to X4 played.",
  item,
};
