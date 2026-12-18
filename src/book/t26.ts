import { mod12, noteName, pc, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { sp, stackUp } from "./common";
import { PLAIN } from "./t18";

/** Block Chords (T26), book pages 238 to 244. Answers: Skills Check Key pages 61 and 62. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const plainPc = (x: number) => sp(PLAIN[mod12(x)]);

type Q = "maj" | "min";
/** The 6 chord of the ladder: 1 3 5 6, or 1 flat 3 5 6 in minor. */
const sixth = (h: Spelled, q: Q) => [h, spellAbove(h, 2, q === "maj" ? 4 : 3), spellAbove(h, 4, 7), spellAbove(h, 5, 9)];
const sixthName = (h: Spelled, q: Q) => `${noteName(h)}${q === "maj" ? "6" : "m6"}`;
/** The dim7 a whole step above the home: its root by letter, the rest by their plain names (D F A♭ B). */
const dimRoot = (h: Spelled) => spellAbove(h, 1, 2);
const dim7 = (h: Spelled) => {
  const d = dimRoot(h);
  return [d, ...[3, 6, 9].map((x) => plainPc(pc(d) + x))];
};
const dimName = (h: Spelled) => `${noteName(dimRoot(h))}dim7`;
/** The ladder's eight melody notes: the scale with a flat 6 added. */
const LETTERS = [0, 1, 2, 3, 4, 5, 5, 6];
const SEMIS: Record<Q, number[]> = { maj: [0, 2, 4, 5, 7, 8, 9, 11], min: [0, 2, 3, 5, 7, 8, 9, 11] };
const melodyOf = (h: Spelled, q: Q) => LETTERS.map((l, i) => spellAbove(h, l, SEMIS[q][i]));
const ladderName = (h: Spelled, q: Q) => `the ${noteName(h)}${q === "min" ? " minor" : ""} ladder`;

/** The rung under a melody note: its chord turned so the melody is on top. */
function rung(h: Spelled, q: Q, m: Spelled) {
  const six = sixth(h, q);
  const onSix = six.some((x) => pc(x) === pc(m));
  const chord = onSix ? six : dim7(h);
  const i = chord.findIndex((x) => pc(x) === pc(m));
  // The melody keeps its own spelling on top (F♯ in the G ladder, where the dim7 reads G♭).
  return { name: onSix ? sixthName(h, q) : dimName(h), onSix, notes: [...chord.slice(i + 1), ...chord.slice(0, i), m] };
}

type Sev = "maj7" | "m7" | "dim7";
const SEV: Record<Sev, number[]> = { maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], dim7: [0, 3, 6, 9] };

function item(id: string): BookItem {
  const [kind, a, b, c] = id.split(":");
  switch (kind) {
    case "which": {
      // Exercises 1 and 3, skill 1, pages 1 and 2: the 6 chord or the dim7.
      const h = sp(a);
      const q = b as Q;
      const m = sp(c);
      const r = rung(h, q, m);
      return {
        prompt: `Melody ${noteName(m)} in ${ladderName(h, q)}: which chord goes under it?`,
        answer: { kind: "choice", options: [sixthName(h, q), dimName(h)], right: [r.name], cols: 2 },
        why: () =>
          r.onSix
            ? `${noteName(m)} is a note of ${sixthName(h, q)} (${said(sixth(h, q))}): the 6 chord.`
            : `${noteName(m)} falls between the notes of ${sixthName(h, q)}: the dim7, ${said(dim7(h))}.`,
        label: `Melody ${noteName(m)}: ${r.name}`,
        answerText: r.name,
        sound: [...stackUp(r.notes, 57)],
      };
    }
    case "rung":
    case "lock": {
      // Exercises 1 and 3, skills 1 to 3, pages 1 and 2: the right hand under a melody note; locked adds the left hand.
      const h = sp(a);
      const q = b as Q;
      const m = sp(c);
      const r = rung(h, q, m);
      const lock = kind === "lock";
      const ns = lock ? [...r.notes, m] : r.notes;
      const rh = stackUp(r.notes, 57);
      return {
        prompt: lock
          ? `Locked hands, ${ladderName(h, q)}, melody ${noteName(m)}: the right hand bottom to top, then the left hand.`
          : `Melody ${noteName(m)} in ${ladderName(h, q)}: the right hand, bottom to top, melody on top.`,
        help: `${r.onSix ? "A note of the 6 chord" : "A note between: the dim7"}. Either name of a key is fine.`,
        answer: { kind: "notes", notes: ns, anyName: true, ...(lock ? { labels: ["right hand", "", "", "", "left hand"], cols: 4 } : {}) },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length < 4) return "";
          if (pc(g.notes[3]) !== pc(m)) return `Keep the melody as the top note: end on ${noteName(m)}. ${r.name} turned: ${said(r.notes)}.`;
          if (lock && g.notes.length === 5 && pc(g.notes[4]) !== pc(m)) return `The left hand doubles the melody an octave down: ${noteName(m)}.`;
          return `${noteName(m)} takes ${r.name}, turned so ${noteName(m)} is on top: ${said(r.notes)}.`;
        },
        label: `${lock ? "Locked: " : ""}melody ${noteName(m)}, ${ladderName(h, q)}`,
        answerText: `${r.name}, ${said(r.notes)}${lock ? `, left hand ${noteName(m)}` : ""}`,
        sound: lock ? [rh[3] - 12, ...rh] : rh,
      };
    }
    case "shapes": {
      // Exercise 2, skill 4, X1, X2: the two shapes of a ladder.
      const h = sp(a);
      const q = (b as Q) || "maj";
      const six = sixth(h, q);
      const dim = dim7(h);
      return {
        prompt: `${ladderName(h, q).replace(/^the/, "The")}: the ${q === "maj" ? "6" : "m6"} chord, then the dim7 a whole step above its root.`,
        help: "Both from their roots. Either name of a key is fine.",
        answer: { kind: "notes", notes: [...six, ...dim], labels: [sixthName(h, q), "", "", "", dimName(h), "", "", ""], anyName: true, cols: 4 },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length === 8 && pc(g.notes[4]) === pc(h)) return `The dim7 starts a whole step above ${noteName(h)}: ${dimName(h)}, not ${noteName(h)}dim7.`;
          if (g.kind === "notes" && g.notes.length >= 4 && q === "min" && pc(g.notes[1]) === mod12(pc(h) + 4)) return `Minor takes ${sixthName(h, q)}: ${said(six)}.`;
          return `${sixthName(h, q)} is ${said(six)}; ${dimName(h)} is ${said(dim)}.`;
        },
        label: `The two shapes of ${ladderName(h, q)}`,
        answerText: `${sixthName(h, q)} ${said(six)}; ${dimName(h)} ${said(dim)}`,
        sound: [...stackUp(six, 55), ...stackUp(dim, 55)],
      };
    }
    case "ladder": {
      // Exercise 4, skill 7, X1, X3, page 3: which ladder a chart symbol takes.
      const h = sp(a);
      const sym = b;
      const minor = sym === "m7";
      const dom = sym === "7";
      const right = dom ? "a shell, no ladder" : ladderName(h, minor ? "min" : "maj");
      const options = [ladderName(h, "maj"), ladderName(h, "min"), "a shell, no ladder"];
      return {
        prompt: `${noteName(h)}${sym === "maj" ? "maj7" : sym} on a chart${dom ? ", passing quickly" : ""}: which ladder under the melody?`,
        answer: { kind: "choice", options, right: [right], cols: 3 },
        why: () =>
          dom
            ? "A dominant that goes by quickly takes a plain shell."
            : minor
              ? `Over a m7 chord, use the minor ladder: ${sixthName(h, "min")} and ${dimName(h)}.`
              : `A major chord takes the major sixth ladder: ${sixthName(h, "maj")} and ${dimName(h)}.`,
        label: `${noteName(h)}${sym === "maj" ? "maj7" : sym}: the ladder`,
        answerText: right,
      };
    }
    case "drop": {
      // X4: drop 2, the second note from the top an octave down.
      const h = sp(a);
      const q = b as Q;
      const m = sp(c);
      const r = rung(h, q, m);
      const [n1, n2, n3, top] = r.notes;
      const ns = [n3, n1, n2, top];
      const rh = stackUp(r.notes, 57);
      return {
        prompt: `Drop 2 on melody ${noteName(m)} in ${ladderName(h, q)} (${said(r.notes)}): the left hand's note, then the right hand's three.`,
        help: "The second note from the top goes down an octave; the melody is still the top note.",
        answer: { kind: "notes", notes: ns, labels: ["left hand", "right hand", "", ""], anyName: true, cols: 4 },
        why: (g) =>
          g.kind === "notes" && g.notes.length && pc(g.notes[0]) === pc(top)
            ? `Keep the melody as the top note. Drop the note just under it: ${noteName(n3)}.`
            : `${said(r.notes)}: the second from the top is ${noteName(n3)}. It goes down; ${said([n1, n2, top])} stay.`,
        label: `Drop 2 on melody ${noteName(m)}`,
        answerText: `${noteName(n3)} below, ${said([n1, n2, top])} above`,
        sound: [rh[2] - 12, rh[0], rh[1], rh[3]],
      };
    }
    case "hear": {
      // Skill 6, exercise 5: maj7, m7 or dim7.
      const r = sp(a);
      const k = b as Sev;
      const low = stackUp([r], 52)[0];
      return {
        prompt: "A chord. maj7, m7 or dim7?",
        show: { play: { chords: [SEV[k].map((x) => low + x)] } },
        answer: { kind: "choice", options: ["maj7", "m7", "dim7"], right: [k], cols: 3 },
        why: () =>
          ({
            maj7: "A major triad with the 7th a half step under the octave: maj7.",
            m7: "A minor triad with a flat 7: m7.",
            dim7: "All minor 3rds, four of them stacked: dim7.",
          })[k],
        label: `Hear it: ${k} on ${noteName(r)}`,
        answerText: k,
      };
    }
  }
  throw new Error(`T26: unknown item ${id}`);
}

const NAMES = (h: string, q: Q) => melodyOf(sp(h), q).map(noteName);
const rungs = (h: string, q: Q, ms: string[] = NAMES(h, q)) => ms.map((m) => `rung:${h}:${q}:${m}`);
const whichs = (h: string, q: Q, ms: string[] = NAMES(h, q)) => ms.map((m) => `which:${h}:${q}:${m}`);
const HOMES = ["C", "F", "G", "B♭", "D", "E♭", "A"];

export const T26: Chapter = {
  id: "t26",
  code: "T26",
  title: "Block Chords",
  pages: "book pages 238 to 244",
  steps: [
    {
      name: "The pages: a chord under every note, the minor ladder, reading a chart",
      blurb: "Page 1's C ladder, page 2's C minor ladder and the Blue Bossa bars, page 3's chart reading.",
      sheet: ["which:C:maj:C", "rung:C:maj:C", "which:C:maj:D", "rung:C:maj:D", "rung:C:maj:E", "rung:C:min:C", "rung:C:min:E♭", "rung:C:min:F", "ladder:C:m7", "ladder:F:m7", "ladder:C:maj", "ladder:G:7"],
      pool: [...rungs("C", "maj"), ...rungs("C", "min"), ...whichs("C", "maj"), ...whichs("C", "min"), ...["C", "F", "G", "D"].flatMap((h) => ["maj", "m7", "7"].map((s) => `ladder:${h}:${s}`))],
      perRound: 8,
    },
    {
      name: "1 The C ladder",
      blurb: "Melody D, F, G, A♭ and B: the chord, then the right hand with the melody on top.",
      sheet: ["D", "F", "G", "A♭", "B"].flatMap((m) => [`which:C:maj:${m}`, `rung:C:maj:${m}`]),
      pool: [...rungs("C", "maj"), ...whichs("C", "maj"), ...rungs("F", "maj"), ...rungs("G", "maj")],
      perRound: 8,
    },
    {
      name: "2 Two shapes per key",
      blurb: "F, G, B♭ and D: the 6 chord and the dim7 a whole step above.",
      sheet: ["F", "G", "B♭", "D"].map((h) => `shapes:${h}`),
      pool: [...HOMES, "E", "A♭"].map((h) => `shapes:${h}`),
      perRound: 4,
    },
    {
      name: "3 The minor ladder",
      blurb: "In C minor, melody D, F, A♭ and B: the chord and the four notes.",
      sheet: ["D", "F", "A♭", "B"].flatMap((m) => [`which:C:min:${m}`, `rung:C:min:${m}`]),
      pool: [...rungs("C", "min"), ...whichs("C", "min"), ...rungs("F", "min"), ...rungs("D", "min"), ...rungs("G", "min")],
      perRound: 8,
    },
    {
      name: "4 Which ladder",
      blurb: "Cmaj7, Dm7, Fmaj7 and Gm7 on a chart: the ladder for each.",
      sheet: ["C:maj", "D:m7", "F:maj", "G:m7"].map((x) => `ladder:${x}`),
      pool: HOMES.flatMap((h) => ["maj", "m7", "7"].map((s) => `ladder:${h}:${s}`)),
      perRound: 6,
    },
    {
      name: "5 At the piano",
      blurb: "Written here, played in the lesson: the C ladder locked, the C and F minor ladders, the Blue Bossa bars, then maj7, m7 or dim7 by ear.",
      sheet: ["lock:C:maj:C", "lock:C:maj:D", "lock:C:maj:E", "shapes:C:min", "shapes:F:min", "ladder:C:m7", "ladder:F:m7", "hear:C:maj7", "hear:D:m7", "hear:E:dim7"],
      pool: [
        ...NAMES("C", "maj").map((m) => `lock:C:maj:${m}`),
        ...["C", "F", "D", "G"].map((h) => `shapes:${h}:min`),
        ...["C", "D", "E", "F", "G", "A"].flatMap((r) => (["maj7", "m7", "dim7"] as Sev[]).map((k) => `hear:${r}:${k}`)),
      ],
      perRound: 8,
    },
    {
      name: "X1 Two ladders, one tune",
      blurb: "Extra credit: the F ladder's two shapes, and the ladder under the C and the F bars.",
      sheet: ["shapes:F", "ladder:C:maj", "ladder:F:maj"],
      pool: [...["F", "G", "C"].map((h) => `shapes:${h}`), ...["C", "F", "G"].map((h) => `ladder:${h}:maj`)],
      perRound: 3,
    },
    {
      name: "X2 Round the circle",
      blurb: "Extra credit: the major ladder's two shapes in F, B♭, E♭, G, D and A.",
      sheet: ["F", "B♭", "E♭", "G", "D", "A"].map((h) => `shapes:${h}`),
    },
    {
      name: "X3 A minor tune, blocked",
      blurb: "Extra credit: Solar's opening, Cm, then Gm7 and C7: the ladder for each bar.",
      sheet: ["ladder:C:m7", "ladder:G:m7", "ladder:C:7"],
      pool: [...["C", "G", "D", "F"].flatMap((h) => [`ladder:${h}:m7`, `ladder:${h}:7`]), ...rungs("G", "min")],
      perRound: 4,
    },
    {
      name: "X4 Drop 2",
      blurb: "Extra credit: each rung of the C ladder opened out, the second note from the top an octave down.",
      sheet: ["C", "D", "E", "F"].map((m) => `drop:C:maj:${m}`),
      pool: [...NAMES("C", "maj").map((m) => `drop:C:maj:${m}`), ...NAMES("F", "maj").map((m) => `drop:F:maj:${m}`)],
      perRound: 4,
    },
  ],
  skills: {
    A: [
      ...rungs("C", "maj"),
      ...["D", "E", "F", "G"].map((m) => `lock:C:maj:${m}`),
      ...rungs("C", "min", ["E♭", "A♭"]),
      ...rungs("F", "min", ["A♭", "D♭"]),
      ...["F", "G", "B♭", "D"].map((h) => `shapes:${h}`),
      ...["C:maj7", "D:dim7", "E:m7", "F:dim7", "G:maj7", "A:m7"].map((x) => `hear:${x}`),
      "ladder:C:m7",
      "ladder:F:m7",
    ],
    B: [
      ...rungs("C", "maj").reverse(),
      ...["G", "A", "B♭", "C"].map((m) => `lock:F:maj:${m}`),
      ...rungs("D", "min", ["F", "B♭"]),
      ...rungs("G", "min", ["B♭", "E♭"]),
      ...["E♭", "A", "E", "A♭"].map((h) => `shapes:${h}`),
      ...["C:m7", "D:maj7", "E:dim7", "F:m7", "G:dim7", "A:maj7"].map((x) => `hear:${x}`),
      "ladder:C:m7",
      "ladder:F:m7",
    ],
  },
  atLesson:
    "Skills 1, 2, 3 and 7 are played in the lesson; here you write each rung and the ladder. Skill 5 is a phrase you know, blocked at the piano, so it stays in the lesson. Skill 6 is heard here as in the lesson. Exercise 5 and Extra Credit are played in the lesson.",
  item,
};
