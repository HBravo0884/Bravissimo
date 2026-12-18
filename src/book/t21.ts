import { noteName, pc, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { MINOR_SEMIS, MAJOR_SEMIS, scaleFrom, sp, stackUp } from "./common";
import { plainOf } from "./t18";

/** The Melodic Minor Modes (T21), book pages 203 to 209. Answers: Skills Check Key pages 51 and 52. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
/** A name as the sheet would write it: the letters, unless they need C♭, F♭, E♯, B♯ or a double. */
const nice = (n: Spelled) =>
  Math.abs(n.acc) > 1 || (n.acc === -1 && (n.letter === "C" || n.letter === "F")) || (n.acc === 1 && (n.letter === "E" || n.letter === "B")) ? plainOf(n) : n;

const mm = (home: Spelled) => scaleFrom(home, MINOR_SEMIS.mel);
const withTop = (ns: Spelled[]) => [...ns, ns[0]];
/** Mode k (1 to 7) of a melodic minor: its notes from its k-th note. */
const modeOf = (parent: Spelled, k: number) => {
  const s = mm(parent);
  return withTop([...s.slice(k - 1), ...s.slice(0, k - 1)]);
};
const MODE_NAME = ["Melodic minor", "Dorian ♭2", "Lydian augmented", "Lydian dominant", "Mixolydian ♭6", "Locrian ♯2", "Altered"];
const MODE_FITS = ["m(maj7), m6", "sus ♭9", "maj7♯5", "7♯11", "7♭13", "ø", "7alt"];
const fitsOf = (r: string, k: number) => [`${r}m(maj7) or ${r}m6`, `${r}sus♭9`, `${r}maj7♯5`, `${r}7♯11`, `${r}7♭13`, `${r}ø`, `${r}7alt`][k - 1];
/** The parent of a mode from its root: the 4th mode a 5th up, the 6th a minor 3rd up, the 7th a half step up. */
const parentOf = (root: Spelled, k: number): Spelled => {
  const steps = [0, 6, 5, 4, 3, 2, 1][k - 1];
  const semis = [0, 10, 9, 7, 5, 3, 1][k - 1];
  return spellAbove(root, steps, semis);
};
/** The note that gives a mode its name, and what it is. */
const TRAIT: Record<number, { degree: number; what: string; plain: string }> = {
  2: { degree: 1, what: "the flat 2nd", plain: "Dorian has a plain 2nd" },
  3: { degree: 4, what: "the raised 5th", plain: "Lydian has a plain 5th" },
  4: { degree: 3, what: "the raised 4th", plain: "Mixolydian has a plain 4th" },
  6: { degree: 1, what: "the plain 2nd", plain: "Locrian has a flat 2nd" },
};

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "mm":
    case "down": {
      // Exercise 1, skills 1 and 2: the melodic minor from its home, up, or down with the same notes.
      const home = sp(a);
      const up = withTop(mm(home));
      const ns = kind === "down" ? [...up].reverse() : up;
      return {
        prompt: kind === "down" ? `${noteName(home)} melodic minor, coming down from the top ${noteName(home)}.` : `${noteName(home)} melodic minor, up from ${noteName(home)}.`,
        help: kind === "down" ? "The jazz minor keeps its raised 6th and 7th on the way down." : "Major with a flat 3rd: the walk is 2 1 2 2 2 2 1.",
        answer: { kind: "notes", notes: ns, cols: 4 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 8) return "";
          const natural = scaleFrom(home, MINOR_SEMIS.nat);
          const at = (i: number) => (kind === "down" ? 7 - i : i);
          if ([5, 6].some((d) => pc(g.notes[at(d)]) === pc(natural[d]))) return `The jazz minor keeps the raised 6th and 7th, ${noteName(up[5])} and ${noteName(up[6])}, both ways.`;
          return `${noteName(home)} major with the 3rd lowered to ${noteName(up[2])}: ${said(up)}.`;
        },
        label: `${noteName(home)} melodic minor${kind === "down" ? ", down" : ""}`,
        sound: kind === "down" ? stackUp(up, 55).reverse() : stackUp(up, 55),
      };
    }
    case "modes47": {
      // Exercise 1: the roots of the 4th and 7th modes.
      const home = sp(a);
      const s = mm(home);
      return {
        prompt: `${noteName(home)} melodic minor: the roots of its 4th mode (Lydian dominant) and its 7th mode (altered).`,
        answer: { kind: "notes", notes: [s[3], s[6]], labels: ["Lydian dominant", "altered"] },
        why: () => `The 4th mode starts on the 4th note, ${noteName(s[3])}; the 7th mode on the raised 7th, ${noteName(s[6])}.`,
        label: `The 4th and 7th modes of ${noteName(home)}`,
        answerText: `${noteName(s[3])} Lydian dominant, ${noteName(s[6])} altered`,
        sound: stackUp(withTop(mm(home)), 55),
      };
    }
    case "mode": {
      // Skill 3, page 2, X1, X2: a mode written from its root.
      const parent = sp(a);
      const k = Number(b);
      const ns = modeOf(parent, k);
      const t = TRAIT[k];
      return {
        prompt: `${noteName(ns[0])} ${MODE_NAME[k - 1]}: ${noteName(parent)} melodic minor from ${noteName(ns[0])}.`,
        help: `It fits ${fitsOf(noteName(ns[0]), k)}.`,
        answer: { kind: "notes", notes: ns, cols: 4 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 8) return "";
          if (t && pc(g.notes[t.degree]) !== pc(ns[t.degree])) return `${t.plain}; this one has ${t.what}, ${noteName(ns[t.degree])}.`;
          return `The notes of ${noteName(parent)} melodic minor, ${said(mm(parent))}, from ${noteName(ns[0])}.`;
        },
        label: `${noteName(ns[0])} ${MODE_NAME[k - 1]}`,
        sound: [stackUp([ns[0]], 40)[0], ...stackUp(ns, 55)],
      };
    }
    case "trait": {
      // Page 2, X1, X2: the note that gives the mode its name.
      const parent = sp(a);
      const k = Number(b);
      const ns = modeOf(parent, k);
      const t = TRAIT[k];
      return {
        prompt: `${noteName(ns[0])} ${MODE_NAME[k - 1]}: the note that gives it its name?`,
        help: `${said(ns)}.`,
        answer: { kind: "notes", notes: [ns[t.degree]] },
        why: () => `${t.what[0].toUpperCase()}${t.what.slice(1)}, ${noteName(ns[t.degree])}: ${t.plain}.`,
        label: `What names ${noteName(ns[0])} ${MODE_NAME[k - 1]}`,
        answerText: `${noteName(ns[t.degree])}, ${t.what}`,
        sound: [stackUp([ns[0]], 40)[0], ...stackUp(ns, 55)],
      };
    }
    case "name": {
      // Page 1's table: which mode starts where.
      const parent = sp(a);
      const k = Number(b);
      const start = mm(parent)[k - 1];
      return {
        prompt: `${noteName(parent)} melodic minor from its ${["1st", "2nd", "3rd", "4th", "5th", "6th", "7th"][k - 1]} note, ${noteName(start)}: which mode?`,
        answer: { kind: "choice", options: MODE_NAME, right: [MODE_NAME[k - 1]], cols: 2 },
        why: () => `Mode ${k}: ${MODE_NAME[k - 1]}, the scale for ${MODE_FITS[k - 1]}.`,
        label: `Mode ${k} of ${noteName(parent)} melodic minor`,
        sound: stackUp(modeOf(parent, k), 55),
      };
    }
    case "parent": {
      // Exercise 2, skill 4, X3: the melodic minor a mode comes from.
      const root = sp(a);
      const k = Number(b);
      const p = parentOf(root, k);
      const rule = k === 4 ? "a 5th up" : k === 6 ? "a minor 3rd up" : k === 7 ? "a half step up" : "";
      return {
        prompt: k === 7 ? `${noteName(root)}7alt: the melodic minor it comes from?` : `${noteName(root)} ${MODE_NAME[k - 1]}: the melodic minor it comes from?`,
        help: "Write its home. Either name of the key is fine.",
        answer: { kind: "notes", notes: [nice(p)], labels: ["mel. minor"], anyName: true },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 1) return "";
          if (k === 4 && pc(g.notes[0]) === pc(spellAbove(root, 3, 5))) return `That is a 4th up. The Lydian dominant is the 4th mode, so its home is a 5th up: ${noteName(nice(p))}.`;
          return `${MODE_NAME[k - 1]} is mode ${k}: its melodic minor is ${rule} from ${noteName(root)}, ${noteName(nice(p))}.`;
        },
        label: `Parent of ${noteName(root)} ${MODE_NAME[k - 1]}`,
        answerText: `${noteName(nice(p))} melodic minor`,
        sound: [stackUp([root], 40)[0], ...stackUp(modeOf(p, k), 55)],
      };
    }
    case "iivi": {
      // Exercise 3, skill 5, X4, page 3's table: three melodic minors for a minor ii V i.
      const key = sp(a);
      const ii = spellAbove(key, 1, 2);
      const v = spellAbove(key, 4, 7);
      const ps = [parentOf(ii, 6), parentOf(v, 7), key];
      return {
        prompt: `${noteName(key)} minor: the melodic minors for ${noteName(ii)}ø, ${noteName(v)}7alt and the i.`,
        help: "A minor 3rd above the ii, a half step above the V, and the key's own. Either name of a key is fine.",
        answer: { kind: "notes", notes: ps.map(nice), labels: [`${noteName(ii)}ø`, `${noteName(v)}7alt`, "i"], anyName: true },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 3) return "";
          if (pc(g.notes[0]) === pc(spellAbove(ii, 1, 2))) return `That is a whole step above ${noteName(ii)}. The half-diminished takes the melodic minor a minor 3rd up: ${noteName(nice(ps[0]))}.`;
          if (pc(g.notes[2]) !== pc(key)) return `The home chord takes its own melodic minor, ${noteName(key)}.`;
          return `${noteName(nice(ps[0]))} over ${noteName(ii)}ø, ${noteName(nice(ps[1]))} over ${noteName(v)}7alt, ${noteName(key)} over the i.`;
        },
        label: `Minor ii V i in ${noteName(key)}`,
        answerText: `${ps.map((p) => noteName(nice(p))).join(", ")} melodic minor`,
        sound: ps.flatMap((p) => stackUp(mm(p).slice(0, 5), 55)),
      };
    }
    case "which": {
      // Exercise 4, skill 7: the mode number a chord takes.
      const root = sp(a);
      const kinds: Record<string, { sym: string; k: number }> = {
        s11: { sym: `${noteName(root)}7♯11`, k: 4 },
        hdim: { sym: `${noteName(root)}ø`, k: 6 },
        alt: { sym: `${noteName(root)}7alt`, k: 7 },
        mmaj7: { sym: `${noteName(root)}m(maj7)`, k: 1 },
        m6: { sym: `${noteName(root)}m6`, k: 1 },
      };
      const { sym, k } = kinds[b];
      return {
        prompt: `${sym}: which melodic minor mode?`,
        answer: { kind: "choice", options: ["1", "4", "6", "7"], right: [String(k)], cols: 2 },
        why: (g) =>
          g.kind === "choice" && g.value === "6" && k === 7
            ? "7alt takes the altered scale, mode 7. Mode 6, Locrian ♯2, is for the half-diminished chord."
            : `${sym} takes mode ${k}, ${MODE_NAME[k - 1]}.`,
        label: `Mode for ${sym}`,
        answerText: `mode ${k}`,
      };
    }
    case "ichord": {
      // Page 3: the minor home chord the melodic minor fits.
      const key = sp(a);
      const s = mm(key);
      const six = b === "6";
      const ns = [s[0], s[2], s[4], six ? s[5] : s[6]];
      const sym = six ? `${noteName(key)}m6` : `${noteName(key)}m(maj7)`;
      return {
        prompt: `${sym}: its four notes, bottom to top.`,
        help: "A minor triad, then the raised note from the melodic minor.",
        answer: { kind: "notes", notes: ns },
        why: () => `${noteName(key)} ${noteName(s[2])} ${noteName(s[4])}, then ${six ? `the raised 6th, ${noteName(s[5])}` : `the raised 7th, ${noteName(s[6])}`}.`,
        label: sym,
        sound: stackUp(ns, 55),
      };
    }
    case "use": {
      // Page 3's second point: which scale for a dominant.
      const stay = a === "stay";
      const right = stay ? "Lydian dominant" : "altered";
      return {
        prompt: stay ? "A dominant that is not going home, like the C7 of a blues: which scale?" : "A dominant going home in minor: which scale?",
        answer: { kind: "choice", options: ["Lydian dominant", "altered", "Locrian ♯2"], right: [right], cols: 3 },
        why: () => (stay ? "The Lydian dominant: its sharp 11 adds color without the lean." : "The altered scale: every bend leans into the landing."),
        label: stay ? "A dominant that stays" : "A dominant going home in minor",
      };
    }
    case "hear": {
      // Skill 6: major, Dorian or melodic minor.
      const root = sp(a);
      const semis = { major: MAJOR_SEMIS, dorian: [0, 2, 3, 5, 7, 9, 10], mm: MINOR_SEMIS.mel }[b] ?? MAJOR_SEMIS;
      const name = { major: "major", dorian: "Dorian", mm: "melodic minor" }[b] ?? "major";
      const ns = withTop(scaleFrom(root, semis));
      return {
        prompt: "A scale, up. Major, Dorian or melodic minor?",
        help: "Listen to the 3rd first, then the 7th.",
        show: { play: { midis: stackUp(ns, 55) } },
        answer: { kind: "choice", options: ["major", "Dorian", "melodic minor"], right: [name], cols: 3 },
        why: () =>
          name === "major" ? "A major 3rd: major." : name === "Dorian" ? "A minor 3rd and a flat 7th: Dorian." : "A minor 3rd and a raised 7th, a half step under the top: melodic minor.",
        label: `Hear it: ${name} on ${noteName(root)}`,
        answerText: name,
      };
    }
  }
  throw new Error(`T21: unknown item ${id}`);
}

const HOMES = ["C", "F", "G", "D", "B♭", "E♭", "A", "E", "A♭", "B"];
const MINOR_KEYS = ["C", "A", "D", "G", "F", "E", "B"];

export const T21: Chapter = {
  id: "t21",
  code: "T21",
  title: "The Melodic Minor Modes",
  pages: "book pages 203 to 209",
  steps: [
    {
      name: "The pages: seven start points, three modes, which chord gets which",
      blurb: "Page 1's seven modes of C melodic minor, page 2's three and their quick finds, page 3's minor ii V i and the i chord.",
      sheet: [
        ...[1, 2, 3, 4, 5, 6, 7].map((k) => `name:C:${k}`),
        "trait:C:4",
        "trait:C:6",
        "parent:F:4",
        "parent:A:6",
        "parent:B:7",
        "iivi:C",
        "ichord:C:maj7",
        "ichord:C:6",
        "use:stay",
        "use:home",
      ],
      pool: [
        ...["C", "G", "F", "D"].flatMap((p) => [1, 2, 3, 4, 5, 6, 7].map((k) => `name:${p}:${k}`)),
        ...["C", "G", "F", "D", "B♭"].flatMap((p) => [2, 3, 4, 6].map((k) => `trait:${p}:${k}`)),
        ...MINOR_KEYS.flatMap((k) => [`ichord:${k}:maj7`, `ichord:${k}:6`]),
        "use:stay",
        "use:home",
      ],
      perRound: 8,
    },
    {
      name: "1 The parent and two modes",
      blurb: "F, G, D, B♭ and E♭: the melodic minor, then the roots of its 4th and 7th modes.",
      sheet: ["F", "G", "D", "B♭", "E♭"].flatMap((h) => [`mm:${h}`, `modes47:${h}`]),
      pool: HOMES.flatMap((h) => [`mm:${h}`, `modes47:${h}`]),
      perRound: 6,
    },
    {
      name: "2 Find the parent",
      blurb: "Six modes: the melodic minor each comes from.",
      sheet: ["G:4", "B:7", "D:6", "C:4", "F♯:7", "E:6"].map((x) => `parent:${x}`),
      pool: ["C", "D", "E", "F", "G", "A", "B", "B♭", "E♭", "F♯"].flatMap((r) => [4, 6, 7].map((k) => `parent:${r}:${k}`)),
      perRound: 8,
    },
    {
      name: "3 The minor ii V i",
      blurb: "A, D, G and C minor: three melodic minors each.",
      sheet: ["A", "D", "G", "C"].map((k) => `iivi:${k}`),
      pool: MINOR_KEYS.map((k) => `iivi:${k}`),
      perRound: 5,
    },
    {
      name: "4 Which mode fits",
      blurb: "Six chords: mode 1, 4, 6 or 7.",
      sheet: ["D:s11", "F:hdim", "E:alt", "G:mmaj7", "B♭:s11", "C:hdim"].map((x) => `which:${x}`),
      pool: ["C", "D", "E", "F", "G", "A", "B♭"].flatMap((r) => ["s11", "hdim", "alt", "mmaj7", "m6"].map((x) => `which:${r}:${x}`)),
      perRound: 8,
    },
    {
      name: "5 At the piano",
      blurb: "Written here, played in the lesson: C, F and G melodic minor down, the three modes from C, the ii V i in C and A minor, then the ear drill.",
      sheet: ["down:C", "down:F", "down:G", "mode:C:4", "mode:C:6", "mode:C:7", "iivi:C", "iivi:A", "hear:C:major", "hear:D:dorian", "hear:F:mm", "hear:G:dorian"],
      pool: [
        ...HOMES.map((h) => `down:${h}`),
        ...["C", "G", "F", "D"].flatMap((p) => [4, 6, 7].map((k) => `mode:${p}:${k}`)),
        ...["C", "D", "F", "G", "A"].flatMap((r) => ["major", "dorian", "mm"].map((x) => `hear:${r}:${x}`)),
      ],
      perRound: 8,
    },
    {
      name: "X1 The third mode: Lydian augmented",
      blurb: "Extra credit: E♭ Lydian augmented, and the note that gives the lift.",
      sheet: ["mode:C:3", "trait:C:3"],
      pool: ["C", "G", "F", "D", "B♭"].flatMap((p) => [`mode:${p}:3`, `trait:${p}:3`]),
      perRound: 4,
    },
    {
      name: "X2 The second mode: Dorian flat 2",
      blurb: "Extra credit: D Dorian ♭2, the Phrygian sus scale.",
      sheet: ["mode:C:2", "trait:C:2"],
      pool: ["C", "G", "F", "D", "B♭"].flatMap((p) => [`mode:${p}:2`, `trait:${p}:2`]),
      perRound: 4,
    },
    {
      name: "X3 Round the circle",
      blurb: "Extra credit: the melodic minor for six altered dominants.",
      sheet: ["C", "F", "B♭", "E♭", "D", "A"].map((r) => `parent:${r}:7`),
      pool: ["C", "F", "B♭", "E♭", "A♭", "D♭", "G♭", "B", "E", "A", "D", "G"].map((r) => `parent:${r}:7`),
      perRound: 6,
    },
    {
      name: "X4 One road, four keys",
      blurb: "Extra credit: the minor ii V i in D, G, F and E minor.",
      sheet: ["D", "G", "F", "E"].map((k) => `iivi:${k}`),
      pool: MINOR_KEYS.map((k) => `iivi:${k}`),
      perRound: 4,
    },
  ],
  skills: {
    A: [
      ...["F", "G", "D", "B♭"].map((h) => `mm:${h}`),
      ...["C", "F", "G"].map((h) => `down:${h}`),
      ...[4, 6, 7].map((k) => `mode:C:${k}`),
      ...["G:4", "B:7", "D:6", "C:4"].map((x) => `parent:${x}`),
      "iivi:C",
      "iivi:A",
      ...["C:major", "D:dorian", "F:mm", "G:dorian", "E:mm", "A:major"].map((x) => `hear:${x}`),
      ...["D:s11", "F:hdim", "E:alt", "G:mmaj7"].map((x) => `which:${x}`),
    ],
    B: [
      ...["E♭", "A", "E", "C"].map((h) => `mm:${h}`),
      ...["G", "C", "D"].map((h) => `down:${h}`),
      ...[4, 6, 7].map((k) => `mode:G:${k}`),
      ...["E:7", "A:6", "F:4", "B♭:7"].map((x) => `parent:${x}`),
      "iivi:D",
      "iivi:G",
      ...["D:mm", "F:major", "C:major", "G:dorian", "B♭:mm", "E:dorian"].map((x) => `hear:${x}`),
      ...["B♭:s11", "C:hdim", "A:alt", "D:m6"].map((x) => `which:${x}`),
    ],
  },
  atLesson:
    "Skill 2 is played up and down with each hand; here you write the scale coming down. Skill 3 is played over the roots; here you write the three modes. Skill 5 is played with its three scales; here you write the parents. Skill 6 is heard here as in the lesson. Exercise 5 and Extra Credit X1, X2 and X4 are played in the lesson.",
  item,
};
