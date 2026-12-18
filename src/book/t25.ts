import { mod12, noteName, pc, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { sp, stackUp } from "./common";
import { PLAIN } from "./t18";

/** Four-Note Scales (T25), book pages 231 to 237. Answers: Skills Check Key pages 59 and 60. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
/** A spelling the letters pad and the piano cannot write by letter: C♭, F♭, E♯, B♯ or a double. */
const odd = (n: Spelled) => Math.abs(n.acc) > 1 || (n.acc === -1 && (n.letter === "C" || n.letter === "F")) || (n.acc === 1 && (n.letter === "E" || n.letter === "B"));
const plainPc = (x: number) => sp(PLAIN[mod12(x)]);
/** The m6 roots as the sheet and the key name them: F♯m6, not G♭m6. */
const m6Root = (x: number) => (mod12(x) === 6 ? sp("F♯") : plainPc(x));

/** The minor sixth chord: 1, flat 3, 5 and 6 of the melodic minor. */
const m6 = (r: Spelled) => [r, spellAbove(r, 2, 3), spellAbove(r, 4, 7), spellAbove(r, 5, 9)];
const m6Name = (r: Spelled) => `${noteName(r)}m6`;
type Role = "hd" | "alt";
const roleSym = (r: Spelled, role: Role) => `${noteName(r)}${role === "hd" ? "ø" : "7alt"}`;
/** The m6 that fits: a minor 3rd up over a ø chord, a half step up over a 7alt. */
const fitFor = (chord: Spelled, role: Role) => m6Root(pc(chord) + (role === "hd" ? 3 : 1));
/** The three m6 scales of a minor ii V i: over the iiø, over the V7alt, at home. */
const threeFor = (home: Spelled) => [m6Root(pc(home) + 5), m6Root(pc(home) + 8), home];
const iiOf = (home: Spelled) => spellAbove(home, 1, 2);
const vOf = (home: Spelled) => spellAbove(home, 4, 7);
const hdChord = (r: Spelled) => [r, spellAbove(r, 2, 3), spellAbove(r, 4, 6), spellAbove(r, 6, 10)];

type Hear = "m7" | "hd" | "mM7";
const HEAR: Record<Hear, { semis: number[]; name: string }> = {
  m7: { semis: [0, 3, 7, 10], name: "m7" },
  hd: { semis: [0, 3, 6, 10], name: "half-diminished" },
  mM7: { semis: [0, 3, 7, 11], name: "m(maj7)" },
};

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "m6": {
      // Exercise 1, skills 1 and 2, page 1: the four notes of a melodic minor's m6.
      const r = sp(a);
      const ns = m6(r);
      return {
        prompt: `${noteName(r)} melodic minor: its four-note scale, the m6 (1, 3, 5 and 6).`,
        help: "Root, minor 3rd, 5th, then the major 6th.",
        answer: { kind: "notes", notes: ns, anyName: ns.some(odd) },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length === 4 && pc(g.notes[3]) === mod12(pc(r) + 10)) return `The last note is the 6th, ${noteName(ns[3])}, not the 7th. Melodic minor's 6th is major.`;
          if (g.kind === "notes" && g.notes.length === 4 && pc(g.notes[3]) === mod12(pc(r) + 8)) return `Melodic minor raises the 6th: ${noteName(ns[3])}.`;
          return `${noteName(r)}, the minor 3rd ${noteName(ns[1])}, the 5th ${noteName(ns[2])}, the 6th ${noteName(ns[3])}.`;
        },
        label: m6Name(r),
        answerText: said(ns),
        sound: stackUp(ns, 55),
      };
    }
    case "serves": {
      // Exercise 1: the ø and the 7alt a melodic minor's m6 serves.
      const r = sp(a);
      const role = b as Role;
      const chord = plainPc(pc(r) + (role === "hd" ? -3 : -1));
      return {
        prompt: `${m6Name(r)} (${said(m6(r))}) serves a ${role === "hd" ? "half-diminished chord" : "7alt"}. On which root?`,
        help: role === "hd" ? "A minor 3rd below the m6. Either name of a key is fine." : "A half step below the m6. Either name of a key is fine.",
        answer: { kind: "notes", notes: [chord], anyName: true },
        why: (g) =>
          g.kind === "notes" && g.notes.length && role === "alt" && pc(g.notes[0]) === mod12(pc(r) - 3)
            ? `That is the ø. The 7alt sits a half step below ${noteName(r)}: ${noteName(chord)}.`
            : `${role === "hd" ? "A minor 3rd" : "A half step"} below ${noteName(r)}: ${roleSym(chord, role)}.`,
        label: `${m6Name(r)} serves the ${role === "hd" ? "ø" : "7alt"}`,
        answerText: roleSym(chord, role),
        sound: stackUp(m6(r), 55),
      };
    }
    case "which": {
      // Exercise 2, skill 3, page 1's six, X1: the m6 for a chord.
      const chord = sp(a);
      const role = b as Role;
      const r = fitFor(chord, role);
      return {
        prompt: `${roleSym(chord, role)}: which m6? Write its root.`,
        help: role === "hd" ? "A minor 3rd up from the ø's root. Either name of a key is fine." : "A half step up from the dominant's root. Either name of a key is fine.",
        answer: { kind: "notes", notes: [r], anyName: true },
        why: (g) => {
          const got = g.kind === "notes" && g.notes.length ? mod12(pc(g.notes[0]) - pc(chord)) : -1;
          if (role === "alt" && got === 3) return `A minor 3rd up is the ø's rule. A 7alt takes the m6 a half step up: ${m6Name(r)}.`;
          if (role === "hd" && got === 1) return `A half step up is the 7alt's rule. A ø takes the m6 a minor 3rd up: ${m6Name(r)}.`;
          return `${role === "hd" ? "A minor 3rd" : "A half step"} up from ${noteName(chord)}: ${m6Name(r)}, ${said(m6(r))}.`;
        },
        label: `The m6 for ${roleSym(chord, role)}`,
        answerText: m6Name(r),
        sound: [...stackUp([chord], 40), ...stackUp(m6(r), 55)],
      };
    }
    case "key3":
    case "tune": {
      // Exercise 3, skills 4 and 7, page 2's table: the three m6 scales of a minor ii V i.
      const home = sp(a);
      const three = threeFor(home);
      const ii = iiOf(home);
      const v = vOf(home);
      const song = kind === "tune" ? (b === "autumn" ? "The Autumn Leaves ending" : "The Fly Me to the Moon ending") : "";
      const chords = `${noteName(ii)}ø, ${noteName(v)}7${kind === "tune" ? "" : "alt"}, ${noteName(home)}m${kind === "tune" ? "" : "6"}`;
      return {
        prompt: kind === "tune" ? `${song}: ${chords}. The m6 scale over each? Write the three roots.` : `${noteName(home)} minor, ${chords}: the m6 over each. Write the three roots.`,
        help: "Over the ø a minor 3rd up, over the 7alt a half step up, at home the key's own. Either name of a key is fine.",
        answer: { kind: "notes", notes: three, labels: [`${noteName(ii)}ø`, `${noteName(v)}7`, `${noteName(home)}m`], anyName: true },
        why: (g) =>
          g.kind === "notes" && g.notes.length === 3 && pc(g.notes[2]) === pc(three[0])
            ? `At home the scale is ${noteName(home)} minor's own: ${m6Name(home)}.`
            : `${noteName(ii)}ø takes ${m6Name(three[0])}, ${noteName(v)}7alt takes ${m6Name(three[1])}, home is ${m6Name(home)}.`,
        label: kind === "tune" ? song : `${noteName(home)} minor ii V i`,
        answerText: three.map(m6Name).join(", "),
        sound: three.flatMap((r) => stackUp(m6(r), 55)),
      };
    }
    case "turn": {
      // Exercise 4, skill 5, page 1: the ø inside an m6.
      const r = sp(a);
      const hd = spellAbove(r, 5, 9);
      const ns = hdChord(hd);
      return {
        prompt: `${m6Name(r)} turned over is a half-diminished chord. Write it from its root.`,
        help: "Start on the m6's 6th.",
        answer: { kind: "notes", notes: ns, anyName: ns.some(odd) },
        why: (g) =>
          g.kind === "notes" && g.notes.length && pc(g.notes[0]) === mod12(pc(r) + 3)
            ? `The ø starts on ${m6Name(r)}'s top note, the 6th, ${noteName(hd)}; then the root, 3rd and 5th of the m6.`
            : `${said(m6(r))} from ${noteName(hd)}: ${noteName(hd)}ø, ${said(ns)}.`,
        label: `${m6Name(r)} turned over`,
        answerText: `${noteName(hd)}ø, ${said(ns)}`,
        sound: stackUp(ns, 52),
      };
    }
    case "hear": {
      // Skill 6, exercise 5: m7, half-diminished or m(maj7).
      const r = sp(a);
      const k = b as Hear;
      const low = stackUp([r], 52)[0];
      return {
        prompt: "A chord. m7, half-diminished or m(maj7)?",
        show: { play: { chords: [HEAR[k].semis.map((x) => low + x)] } },
        answer: { kind: "choice", options: ["m7", "half-diminished", "m(maj7)"], right: [HEAR[k].name], cols: 3 },
        why: () =>
          ({
            m7: "A minor triad with a flat 7: m7.",
            hd: "The 5th is flat: half-diminished.",
            mM7: "A minor triad with the major 7th on top, a half step under the octave: m(maj7).",
          })[k],
        label: `Hear it: ${HEAR[k].name} on ${noteName(r)}`,
        answerText: HEAR[k].name,
      };
    }
    case "six": {
      // X3: the major sixth, the major cousin.
      const r = sp(a);
      const ns = [r, spellAbove(r, 2, 4), spellAbove(r, 4, 7), spellAbove(r, 5, 9)];
      return {
        prompt: `The major sixth scale on ${noteName(r)}: ${noteName(r)}6, four notes.`,
        help: "Root, major 3rd, 5th, 6th. No 7th.",
        answer: { kind: "notes", notes: ns },
        why: (g) =>
          g.kind === "notes" && g.notes.length === 4 && pc(g.notes[3]) === mod12(pc(r) + 11)
            ? `The 6 takes the place of the 7th: ${noteName(ns[3])}, not ${noteName(g.notes[3])}.`
            : `${noteName(r)} major's 1, 3, 5 and 6: ${said(ns)}.`,
        label: `${noteName(r)}6`,
        answerText: said(ns),
        sound: stackUp(ns, 55),
      };
    }
    case "snake": {
      // X2: the chain with the scales alternating.
      const first = a === "down" ? "down" : "up";
      const other = first === "up" ? "down" : "up";
      const right = [0, 1, 2, 3, 4, 5].map((i) => (i % 2 ? other : first));
      return {
        prompt: `Levine's chain, every other scale turned round, starting ${first}. Which way does each go?`,
        answer: { kind: "seq", tokens: ["up", "down"], right, labels: ["Eø", "A7alt", "Dø", "G7alt", "Cø", "F7alt"] },
        why: () => "They alternate: the line snakes instead of climbing.",
        label: `The chain, starting ${first}`,
        answerText: right.join(", "),
      };
    }
    case "out": {
      // X4: the one rule, no note outside the three scales.
      const home = sp(a);
      const i = Number(b);
      const inside = new Set(threeFor(home).flatMap((r) => m6(r).map(pc)));
      const outs = Array.from({ length: 12 }, (_, x) => mod12(pc(home) + x)).filter((x) => !inside.has(x));
      const ins = [...inside].sort((x, y) => mod12(x - pc(home)) - mod12(y - pc(home)));
      const wrong = outs[i % outs.length];
      const picks = [ins[(i * 3 + 1) % ins.length], ins[(i * 3 + 3) % ins.length], ins[(i * 3 + 6) % ins.length]];
      const options = [...picks.map((x) => PLAIN[x]), PLAIN[wrong]].sort();
      const [ii, v] = [iiOf(home), vOf(home)];
      return {
        prompt: `A line over ${noteName(ii)}ø, ${noteName(v)}7alt, ${noteName(home)}m6 uses only ${threeFor(home).map(m6Name).join(", ")}. Which note is outside all three?`,
        answer: { kind: "choice", options, right: [PLAIN[wrong]], cols: 2 },
        why: () => `The three scales: ${threeFor(home).map((r) => said(m6(r))).join("; ")}. ${PLAIN[wrong]} is in none of them.`,
        label: `${noteName(home)} minor: the note outside`,
        answerText: PLAIN[wrong],
      };
    }
  }
  throw new Error(`T25: unknown item ${id}`);
}

const MM = ["C", "D", "E♭", "E", "F", "G", "A", "B♭", "B"];
const KEYS = ["A", "G", "C", "E", "D", "F", "B"];
const LEVINE = ["E:hd", "A:alt", "D:hd", "G:alt", "C:hd", "F:alt"].map((x) => `which:${x}`);

export const T25: Chapter = {
  id: "t25",
  code: "T25",
  title: "Four-Note Scales",
  pages: "book pages 231 to 237",
  steps: [
    {
      name: "The pages: four notes that say the chord, where they come from, a key's three",
      blurb: "Page 1's Gm6 and Levine's six, page 2's rules and the table of six minor keys.",
      sheet: ["m6:G", "turn:G", "which:A:alt", ...LEVINE.filter((x) => !x.startsWith("which:A:")), "key3:D", "key3:F"],
      pool: [...MM.map((r) => `m6:${r}`), ...MM.map((r) => `turn:${r}`), ...KEYS.map((k) => `key3:${k}`), ...LEVINE],
      perRound: 8,
    },
    {
      name: "1 The four notes",
      blurb: "C, D, F, A and E♭ melodic minor: the m6, the ø and the 7alt it serves.",
      sheet: ["C", "D", "F", "A", "E♭"].flatMap((r) => [`m6:${r}`, `serves:${r}:hd`, `serves:${r}:alt`]),
      pool: MM.flatMap((r) => [`m6:${r}`, `serves:${r}:hd`, `serves:${r}:alt`]),
      perRound: 6,
    },
    {
      name: "2 Which scale",
      blurb: "Six chords, ø or 7alt: the m6 for each.",
      sheet: ["F:hd", "C:alt", "B:hd", "D:alt", "G:hd", "E:alt"].map((x) => `which:${x}`),
      pool: ["C", "D", "E", "F", "G", "A", "B", "B♭", "E♭"].flatMap((r) => [`which:${r}:hd`, `which:${r}:alt`]),
      perRound: 8,
    },
    {
      name: "3 The three for a key",
      blurb: "A, G, C and E minor: the m6 over the iiø, the V7alt and the i.",
      sheet: ["A", "G", "C", "E"].map((k) => `key3:${k}`),
      pool: KEYS.map((k) => `key3:${k}`),
      perRound: 4,
    },
    {
      name: "4 Turned over",
      blurb: "Gm6, Cm6, Fm6 and Dm6: the ø inside each.",
      sheet: ["G", "C", "F", "D"].map((r) => `turn:${r}`),
      pool: MM.map((r) => `turn:${r}`),
      perRound: 5,
    },
    {
      name: "5 At the piano",
      blurb: "Written here, played in the lesson: Gm6, B♭m6, Dm6, the ii V i in D minor, the Autumn Leaves ending, then the chords by ear.",
      sheet: ["m6:G", "m6:B♭", "m6:D", "key3:D", "tune:G:autumn", "hear:C:m7", "hear:D:hd", "hear:E:mM7"],
      pool: [
        ...MM.map((r) => `m6:${r}`),
        ...KEYS.map((k) => `key3:${k}`),
        ...["C", "D", "E", "F", "G", "A"].flatMap((r) => (["m7", "hd", "mM7"] as Hear[]).map((k) => `hear:${r}:${k}`)),
      ],
      perRound: 8,
    },
    {
      name: "X1 Levine's chain",
      blurb: "Extra credit: figure 18-2's six chords and their six scales; the chain falls by whole steps.",
      sheet: LEVINE,
      pool: ["E", "D", "C", "B♭", "A♭", "G♭"].flatMap((r) => [`which:${r}:hd`, `which:${PLAIN[mod12(pc(sp(r)) + 5)]}:alt`]),
      perRound: 6,
    },
    {
      name: "X2 Both directions",
      blurb: "Extra credit: the chain with every other scale turned round.",
      sheet: ["snake:up", "snake:down"],
    },
    {
      name: "X3 The major sixth, too",
      blurb: "Extra credit: the major sixth scale for F and G, and C6 over the landing.",
      sheet: ["six:F", "six:G", "six:C"],
      pool: ["C", "D", "E♭", "F", "G", "A", "B♭"].map((r) => `six:${r}`),
      perRound: 3,
    },
    {
      name: "X4 Write a line",
      blurb: "Extra credit: the line may use only the notes of the three scales.",
      sheet: ["out:D:0", "out:D:1"],
      pool: ["D", "G", "A", "C", "E"].flatMap((k) => [0, 1, 2, 3].map((i) => `out:${k}:${i}`)),
      perRound: 4,
    },
  ],
  skills: {
    A: [
      ...["C", "D", "F", "A"].map((r) => `m6:${r}`),
      "m6:G",
      "m6:B♭",
      "m6:D:2",
      ...["F:hd", "C:alt", "B:hd", "D:alt", "G:hd", "E:alt"].map((x) => `which:${x}`),
      "key3:D",
      ...["G", "C", "F", "D"].map((r) => `turn:${r}`),
      ...["C:m7", "D:hd", "E:mM7", "F:m7", "G:hd", "A:mM7"].map((x) => `hear:${x}`),
      "tune:G:autumn",
    ],
    B: [
      ...["E♭", "G", "B♭", "E"].map((r) => `m6:${r}`),
      "m6:C",
      "m6:E♭:2",
      "m6:G:2",
      ...["A:hd", "G:alt", "E:hd", "B♭:alt", "D:hd", "A:alt"].map((x) => `which:${x}`),
      "key3:G",
      ...["A", "E", "B♭", "E♭"].map((r) => `turn:${r}`),
      ...["C:hd", "D:mM7", "E:m7", "F:mM7", "G:m7", "A:hd"].map((x) => `hear:${x}`),
      "tune:A:flyme",
    ],
  },
  atLesson:
    "Skills 2, 4 and 7 are played in the lesson, in eighths and in time; here you write the scales. Skill 3 is called and skill 6 played by the teacher; here they are written and heard. Exercise 5 and Extra Credit are played in the lesson.",
  item,
};
