import { mod12, noteName, pc, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { between, scaleFrom, sp, stackUp } from "./common";

/** Fourth Chords and So What Chords (T23), book pages 217 to 223. Answers: Skills Check Key pages 55 and 56. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
/** A spelling the letters pad and the piano cannot write by letter: C♭, F♭, E♯, B♯ or a double. */
const odd = (n: Spelled) => Math.abs(n.acc) > 1 || (n.acc === -1 && (n.letter === "C" || n.letter === "F")) || (n.acc === 1 && (n.letter === "E" || n.letter === "B"));
const fourth = (n: Spelled) => spellAbove(n, 3, 5);
/** Three notes a perfect 4th apart (two fourths): C F B♭. */
const fourths = (root: Spelled) => [root, fourth(root), fourth(fourth(root))];
/** Three fourths and a major 3rd on top: D G C F A. */
const soWhat = (root: Spelled) => {
  const f = fourths(root);
  const top = fourth(f[2]);
  return [...f, top, spellAbove(top, 2, 4)];
};
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const dorian = (root: Spelled) => scaleFrom(root, DORIAN);
/** The stack of fourths on degree k (1 to 7) of a Dorian scale, from the scale's own notes: every third scale note. */
const stair = (root: Spelled, k: number, size = 3) => {
  const s = dorian(root);
  return Array.from({ length: size }, (_, i) => s[(k - 1 + 3 * i) % 7]);
};
const tritoneIn = (ns: Spelled[]) => ns.some((x, i) => ns.slice(i + 1).some((y) => mod12(pc(y) - pc(x)) === 6));
const keysOf = (ns: Spelled[]) => {
  const ms = stackUp(ns, 53);
  return { start: 48, octaves: 2, labels: false, marks: Object.fromEntries(ms.map((m) => [m, "tone" as const])) };
};

/** Page 3: E A D G B over five basses. Each bass by its distance from the So What chord's root. */
type Bass = "m11" | "maj13" | "lyd" | "sus" | "69";
const BASS_FROM: Record<Bass, [number, number]> = { m11: [0, 0], maj13: [5, 8], lyd: [1, 1], sus: [3, 5], "69": [2, 3] };
const bassName = (b: Spelled, k: Bass) =>
  ({ m11: `${noteName(b)}m11`, maj13: `${noteName(b)}maj13`, lyd: `${noteName(b)}maj13♯11`, sus: `${noteName(b)}9sus4`, "69": `${noteName(b)}6/9 with no 7th` })[k];
const BASS_WHY: Record<Bass, string> = {
  m11: "Over its own root it holds the root, minor 3rd, 5th and 7th, with the 11th inside: m11.",
  maj13: "The bass is a major 3rd under the bottom note: the stack becomes the 3rd, 5th, 7th, 9th and 13th of a major 7th chord.",
  lyd: "The bass sits a half step below the bottom note: the stack becomes the major 7th, 3rd, 13th, 9th and sharp 11. Lydian.",
  sus: "The bass is a 4th under the bottom note: over it the stack gives the 5th, root, 4th, flat 7 and 9th. No 3rd: a 9sus4.",
  "69": "The bass is a minor 3rd under the bottom note: the stack gives the 6th, 9th, 5th, root and 3rd. No 7th: a 6/9.",
};

type Int = "M3" | "P4" | "P5";
const INT: Record<Int, { semis: number; name: string }> = { M3: { semis: 4, name: "major 3rd" }, P4: { semis: 5, name: "perfect 4th" }, P5: { semis: 7, name: "perfect 5th" } };

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "fourths":
    case "over": {
      // Exercise 1, skill 1, page 1; X2: three notes a perfect 4th apart.
      const root = sp(a);
      const ns = fourths(root);
      const anyName = ns.some(odd);
      return {
        prompt: kind === "over" ? `${noteName(root)}7 in the blues: the stack of fourths from ${noteName(root)}.` : `Three fourths from ${noteName(root)}: two perfect 4ths stacked.`,
        help: kind === "over" ? "Left hand on the root; this is the right hand. No 3rd." : "Each note four keys above the last, skipping three letters.",
        answer: { kind: "notes", notes: ns, anyName },
        why: (g) => {
          if (g.kind !== "notes") return "";
          const i = g.notes.findIndex((x, j) => j > 0 && between(g.notes[j - 1], x) === 5);
          if (i > 0) return `${noteName(g.notes[i - 1])} up to ${noteName(g.notes[i])} has five keys in between: that is the tritone. A perfect 4th has four.`;
          return `${noteName(ns[0])}, a perfect 4th up ${noteName(ns[1])}, another ${noteName(ns[2])}.`;
        },
        label: `${kind === "over" ? `${noteName(root)}7 in fourths` : `Fourths on ${noteName(root)}`}`,
        answerText: said(ns),
        sound: stackUp(ns, 55),
      };
    }
    case "sowhat": {
      // Exercise 1, skills 1 and 2, page 1, X4: the So What chord.
      const root = sp(a);
      const ns = soWhat(root);
      const anyName = ns.some(odd);
      return {
        prompt: `The So What chord on ${noteName(root)}, bottom to top.`,
        help: "Three perfect 4ths, then a major 3rd on top.",
        answer: { kind: "notes", notes: ns, anyName },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length === 5 && mod12(pc(g.notes[4]) - pc(ns[3])) === 3)
            return `The top step is a major 3rd: ${noteName(ns[3])} up to ${noteName(ns[4])}, not ${noteName(g.notes[4])}.`;
          if (g.kind === "notes" && g.notes.length === 5 && mod12(pc(g.notes[4]) - pc(ns[3])) === 5) return "Four fourths is another chord. The So What chord ends with a major 3rd.";
          return `${said(ns.slice(0, 4))} in fourths, then ${noteName(ns[4])} a major 3rd above.`;
        },
        label: `So What chord on ${noteName(root)}`,
        answerText: said(ns),
        sound: stackUp(ns, 50),
      };
    }
    case "reads": {
      // Exercise 1 (the last column), page 1's table.
      const root = sp(a);
      const r = noteName(root);
      const ns = soWhat(root);
      const right = `${r}m7 with the 11th`;
      return {
        prompt: `${said(ns)}: what does it read as?`,
        answer: { kind: "choice", options: [right, `${r}7sus4`, `${r}maj7 with the 9th`, `${r}6/9`], right: [right], cols: 2 },
        why: () => `It holds ${r}, ${noteName(ns[3])}, ${noteName(ns[4])} and ${noteName(ns[2])}: ${r}m7. ${noteName(ns[1])} is the 11th, tucked inside.`,
        label: `${said(ns)} reads as`,
        answerText: right,
        sound: stackUp(ns, 50),
      };
    }
    case "pt": {
      // Exercise 2, skill 5, page 2: perfect or tritone.
      const ns = a.split("-").map(sp);
      const tri = tritoneIn(ns);
      const right = tri ? "tritone" : "perfect";
      return {
        prompt: `${said(ns)}: perfect, or tritone?`,
        help: "A perfect 4th has four keys in between. Count each step.",
        show: kind === "pt" && b === "show" ? { keys: keysOf(ns) } : undefined,
        answer: { kind: "choice", options: ["perfect", "tritone"], right: [right], cols: 2 },
        why: () => {
          const steps = [0, 1].map((i) => `${noteName(ns[i])} to ${noteName(ns[i + 1])}, ${between(ns[i], ns[i + 1])} keys`);
          return tri ? `${steps.join("; ")}. Five keys in between is the tritone.` : `${steps.join("; ")}. Four keys in between both times: perfect.`;
        },
        label: `${said(ns)}: perfect or tritone`,
        answerText: right,
        sound: stackUp(ns, 55),
      };
    }
    case "bass": {
      // Exercise 3, skill 6, page 3: one stack over five basses.
      const top = sp(a);
      const k = b as Bass;
      const ns = soWhat(top);
      const [steps, semis] = BASS_FROM[k];
      const bass = spellAbove(top, steps, semis);
      const all = (["m11", "maj13", "lyd", "sus", "69"] as Bass[]).map((x) => bassName(spellAbove(top, ...BASS_FROM[x]), x));
      const right = bassName(bass, k);
      const low = stackUp([bass], 36)[0];
      return {
        prompt: `${said(ns)} over ${noteName(bass)} in the bass. Which chord?`,
        help: "Name it from the bass: that note is the root.",
        show: { play: { chords: [[low, ...stackUp(ns, 55)]] } },
        answer: { kind: "choice", options: all, right: [right], cols: 2 },
        why: (g) => (g.kind === "choice" && g.value === all[0] && k !== "m11" ? `The bass is ${noteName(bass)}, not ${noteName(top)}: name the chord from the bass. ${BASS_WHY[k]}` : BASS_WHY[k]),
        label: `${said(ns)} over ${noteName(bass)}`,
        answerText: right,
        sound: [low, ...stackUp(ns, 55)],
      };
    }
    case "stairs":
    case "stairs4": {
      // Exercise 4, skills 3 and 7, page 2; X1 (four notes): a stack of fourths on a step of a Dorian scale.
      const root = sp(a);
      const k = Number(b);
      const size = kind === "stairs4" ? 4 : 3;
      const scale = dorian(root);
      const ns = stair(root, k, size);
      const inScale = (x: Spelled) => scale.some((s) => pc(s) === pc(x));
      return {
        prompt: `${noteName(root)} Dorian (${said(scale)}): the stack of fourths on ${noteName(scale[k - 1])}, ${size} notes.`,
        help: "Only the scale's notes: from each one, skip two scale notes and land on the next.",
        answer: { kind: "notes", notes: ns, anyName: ns.some(odd) },
        why: (g) => {
          const out = g.kind === "notes" ? g.notes.find((x) => !inScale(x)) : undefined;
          if (out) return `${noteName(out)} is not in ${noteName(root)} Dorian. Count up the scale itself: ${said(ns)}.`;
          return `On ${noteName(ns[0])}: skip two scale notes each time. ${said(ns)}${tritoneIn(ns) ? ", with a tritone inside" : ""}.`;
        },
        label: `${noteName(root)} Dorian, stack on ${noteName(scale[k - 1])}`,
        answerText: said(ns),
        sound: stackUp(ns, 55),
      };
    }
    case "x1tri": {
      // X1: which four-note stacks of C Dorian hold a tritone.
      const root = sp(a);
      const scale = dorian(root);
      const roots = scale.filter((_, i) => tritoneIn(stair(root, i + 1, 4)));
      return {
        prompt: `The seven four-note stacks of ${noteName(root)} Dorian: write the bottom notes of the ones that hold a tritone.`,
        help: "Three of the seven. Any order.",
        answer: { kind: "notes", notes: roots, anyOrder: true },
        why: () => `${roots.map((r) => said(stair(root, scale.indexOf(r) + 1, 4))).join("; ")}: each holds ${noteName(scale[2])} and ${noteName(scale[5])}, five keys in between.`,
        label: `${noteName(root)} Dorian: the stacks with a tritone`,
        answerText: said(roots),
      };
    }
    case "hear": {
      // Skill 4, exercise 5: major 3rd, perfect 4th or perfect 5th.
      const root = sp(a);
      const k = b as Int;
      const low = stackUp([root], 55)[0];
      const options = ["major 3rd", "perfect 4th", "perfect 5th"];
      return {
        prompt: "Two notes, low then high. Major 3rd, perfect 4th or perfect 5th?",
        show: { play: { midis: [low, low + INT[k].semis] } },
        answer: { kind: "choice", options, right: [INT[k].name], cols: 3 },
        why: () => `${INT[k].semis - 1} keys in between: ${INT[k].name}.`,
        label: `Hear it: ${INT[k].name} from ${noteName(root)}`,
        answerText: INT[k].name,
      };
    }
    case "sus": {
      // X3: the sus chord inside the fourths, over a low root.
      const bass = sp(a);
      const ns = fourths(bass);
      const r = noteName(bass);
      const right = `${r}7sus4`;
      const low = stackUp([bass], 36)[0];
      return {
        prompt: `${said(ns)} over a low ${r}. Which chord?`,
        show: { play: { chords: [[low, ...stackUp(ns, 55)]] } },
        answer: { kind: "choice", options: [`${r}7sus4`, `${r}m7`, `${r}7`, `${r}maj7`], right: [right], cols: 2 },
        why: () => `Over ${r}: ${noteName(ns[1])} is the 4th and ${noteName(ns[2])} the flat 7. No 3rd: ${r}7sus4.`,
        label: `${said(ns)} over ${r}`,
        answerText: right,
        sound: [low, ...stackUp(ns, 55)],
      };
    }
    case "res": {
      // X3: one note moves to make G7.
      const bass = sp(a);
      const ns = fourths(bass);
      const r = noteName(bass);
      const third = spellAbove(bass, 2, 4);
      const right = `${noteName(ns[1])} down to ${noteName(third)}`;
      const options = [right, `${noteName(ns[2])} down to ${noteName(spellAbove(bass, 5, 9))}`, `${r} up to ${noteName(spellAbove(bass, 1, 2))}`, `${noteName(ns[2])} up to ${r}`];
      return {
        prompt: `${said(ns)} over ${r} (${r}7sus4) becomes ${r}7 by moving one note. Which?`,
        answer: { kind: "choice", options, right: [right], cols: 2 },
        why: () => `${noteName(ns[1])} is the sus note; a half step down it lands on ${noteName(third)}, the 3rd of ${r}7. ${noteName(ns[2])} is already the flat 7 and holds.`,
        label: `${r}7sus4 to ${r}7`,
        answerText: right,
        sound: [...stackUp([bass, third, ns[2]], 43)],
      };
    }
    case "form": {
      // X4, page 2: So What's thirty-two bars.
      const home = sp(a);
      const up = spellAbove(home, 1, 1);
      const h = `${noteName(home)} Dorian`;
      const u = `${noteName(up)} Dorian`;
      return {
        prompt: "So What: thirty-two bars, AABA, eight bars a section. Which scale is each section?",
        answer: { kind: "seq", tokens: [h, u], right: [h, h, u, h], labels: ["A", "A", "B", "A"] },
        why: () => `Sixteen bars of ${h}, the bridge a half step up in ${u}, then ${h} again.`,
        label: "So What's form",
        answerText: `${h}, ${h}, ${u}, ${h}`,
      };
    }
  }
  throw new Error(`T23: unknown item ${id}`);
}

const SO_WHAT_ROOTS = ["C", "D", "E", "F", "G", "A", "B♭", "B", "E♭"];
const DORIAN_ROOTS = ["C", "D", "E", "F", "G", "A", "B♭", "E♭"];
const stairsOf = (r: string, ks = [1, 2, 3, 4, 5, 6, 7]) => ks.map((k) => `stairs:${r}:${k}`);
const BASSES: Bass[] = ["m11", "maj13", "lyd", "sus", "69"];

export const T23: Chapter = {
  id: "t23",
  code: "T23",
  title: "Fourth Chords and So What Chords",
  pages: "book pages 217 to 223",
  steps: [
    {
      name: "The pages: fourths, the So What chord, the staircase, the bass decides",
      blurb: "Page 1's fourths on C and the So What chord on D, page 2's D Dorian stacks, page 3's one voicing over different basses.",
      sheet: ["fourths:C", "sowhat:D", "reads:D", "sowhat:E", "stairs:D:1", "stairs:D:2", "stairs:D:3", "pt:F-B-E", "pt:C-F-B", "bass:E:maj13", "bass:E:lyd", "bass:E:sus"],
      pool: [
        ...SO_WHAT_ROOTS.flatMap((r) => [`sowhat:${r}`, `reads:${r}`]),
        ...stairsOf("D"),
        ...["D", "E", "A"].flatMap((r) => BASSES.map((k) => `bass:${r}:${k}`)),
      ],
      perRound: 8,
    },
    {
      name: "1 Build the stacks",
      blurb: "Five roots: three fourths, the So What chord, the m7 it reads as.",
      sheet: ["E", "G", "A", "C", "F"].flatMap((r) => [`fourths:${r}`, `sowhat:${r}`, `reads:${r}`]),
      pool: SO_WHAT_ROOTS.flatMap((r) => [`fourths:${r}`, `sowhat:${r}`, `reads:${r}`]),
      perRound: 6,
    },
    {
      name: "2 Perfect or not",
      blurb: "Six stacks of two fourths: perfect, or a tritone.",
      sheet: ["C-F-B♭", "D-G-C", "F-B-E", "G-C-F", "B-E-A", "E-A-D"].map((x) => `pt:${x}`),
      pool: ["C-F-B♭", "D-G-C", "F-B-E", "G-C-F", "B-E-A", "E-A-D", "A-D-G", "C-F-B", "B♭-E♭-A♭", "E♭-A♭-D♭", "B♭-E♭-A", "E♭-A-D", "F-B♭-E♭", "F♯-B-E"].map((x) => `pt:${x}`),
      perRound: 8,
    },
    {
      name: "3 The bass decides",
      blurb: "E A D G B over A, C, F and G.",
      sheet: ["sus", "maj13", "lyd", "69"].map((k) => `bass:E:${k}`),
      pool: ["E", "D", "A"].flatMap((r) => BASSES.map((k) => `bass:${r}:${k}`)),
      perRound: 5,
    },
    {
      name: "4 The staircase",
      blurb: "The stacks on the first three notes of E, G, A and C Dorian.",
      sheet: ["E", "G", "A", "C"].flatMap((r) => stairsOf(r, [1, 2, 3])),
      pool: DORIAN_ROOTS.flatMap((r) => stairsOf(r)),
      perRound: 7,
    },
    {
      name: "5 At the piano",
      blurb: "Written here, played in the lesson: the D and E chords, the E♭ Dorian staircase, then 3rd, 4th or 5th by ear.",
      sheet: ["sowhat:D", "sowhat:E", ...stairsOf("E♭", [1, 2, 3]), "hear:C:P4", "hear:D:M3", "hear:E:P5", "hear:F:P4", "hear:G:P5", "hear:A:M3"],
      pool: [
        ...SO_WHAT_ROOTS.map((r) => `sowhat:${r}`),
        ...stairsOf("E♭"),
        ...["C", "D", "E", "F", "G", "A", "B♭"].flatMap((r) => (["M3", "P4", "P5"] as Int[]).map((k) => `hear:${r}:${k}`)),
      ],
      perRound: 8,
    },
    {
      name: "X1 Four fourths",
      blurb: "Extra credit: four-note stacks through C Dorian, and which hold the tritone.",
      sheet: [...[1, 2, 3, 4, 5, 6, 7].map((k) => `stairs4:C:${k}`), "x1tri:C"],
      pool: [...["C", "D", "G", "F"].flatMap((r) => [1, 2, 3, 4, 5, 6, 7].map((k) => `stairs4:${r}:${k}`)), ...["D", "G", "F"].map((r) => `x1tri:${r}`)],
      perRound: 6,
    },
    {
      name: "X2 The blues in fourths",
      blurb: "Extra credit: a stack of fourths on each chord of the C blues.",
      sheet: ["over:C", "over:F", "over:G"],
      pool: ["C", "F", "G", "B♭", "E♭", "D", "A"].map((r) => `over:${r}`),
      perRound: 3,
    },
    {
      name: "X3 The sus inside the fourths",
      blurb: "Extra credit: G C F over a low G, then one note moves to make G7.",
      sheet: ["sus:G", "res:G"],
      pool: ["C", "D", "F", "G", "A", "B♭"].flatMap((r) => [`sus:${r}`, `res:${r}`]),
      perRound: 4,
    },
    {
      name: "X4 Thirty-two bars of So What",
      blurb: "Extra credit: the form, and the chord a half step up for the bridge.",
      sheet: ["form:D", "sowhat:E♭", "sowhat:F"],
    },
  ],
  skills: {
    A: [
      ...["E", "G", "A", "C"].flatMap((r) => [`fourths:${r}`, `sowhat:${r}`]),
      "sowhat:D",
      "sowhat:E:2",
      ...stairsOf("D"),
      ...(["C:P4", "D:M3", "E:P5", "F:P4", "G:P5", "A:M3"].map((x) => `hear:${x}`)),
      ...["D-G-C", "F-B-E", "G-C-F", "B-E-A", "C-F-B", "E-A-D"].map((x) => `pt:${x}:show`),
      ...["m11", "maj13", "lyd", "sus"].map((k) => `bass:E:${k}`),
      ...stairsOf("E♭", [1, 2, 3]),
    ],
    B: [
      ...["F", "B♭", "D", "B"].flatMap((r) => [`fourths:${r}`, `sowhat:${r}`]),
      "sowhat:E♭",
      "sowhat:F:2",
      ...stairsOf("G"),
      ...(["D:M3", "E:P5", "F:P4", "G:P5", "A:M3", "C:P4"].map((x) => `hear:${x}`)),
      ...["A-D-G", "E-A-D", "F-B-E", "C-F-B♭", "G-C-F", "B-E-A"].map((x) => `pt:${x}:show`),
      ...["maj13", "sus", "m11", "69"].map((k) => `bass:E:${k}`),
      ...stairsOf("E♭", [1, 2, 3]),
    ],
  },
  atLesson:
    "Skills 2, 3 and 7 are played in the lesson, in time; here you write the chords and the stacks. Skill 4 is heard here as in the lesson. Exercise 5 and Extra Credit are played in the lesson; here you write the notes.",
  item,
};
