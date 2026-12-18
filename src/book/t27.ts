import { noteName, pc, spellAbove, triad, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { sp, stackUp } from "./common";
import { seventh } from "./t08";

/** Salsa and Latin Jazz (T27), book pages 245 to 251. Answers: Skills Check Key pages 63 and 64. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");

/** The son clave and the rumba clave, as counts: the three-side, then the two-side. */
const THREE = ["1", "and of 2", "4"];
const THREE_RUMBA = ["1", "and of 2", "and of 4"];
const TWO = ["2", "3"];
const COUNTS = ["1", "and of 1", "2", "and of 2", "3", "and of 3", "4", "and of 4"];
type Clave = "32" | "23" | "r32" | "r23";
const claveOf = (k: Clave) => {
  const three = k.startsWith("r") ? THREE_RUMBA : THREE;
  return k.endsWith("32") ? [...three, ...TWO] : [...TWO, ...three];
};
const claveName = (k: Clave) => `${k.startsWith("r") ? "rumba" : "son"} clave, ${k.endsWith("32") ? "3-2" : "2-3"}`;

/** The loop's chords: 1, flat 7, flat 6, major 5 with its 7th. */
type Kind = "m" | "maj" | "7" | "m7" | "maj7";
const chordNotes = (r: Spelled, k: Kind) =>
  k === "7" ? seventh(r, "dom7") : k === "m7" ? seventh(r, "m7") : k === "maj7" ? seventh(r, "maj7") : triad(r, k === "m" ? "min" : "maj");
const chordName = (r: Spelled, k: Kind) => `${noteName(r)}${k === "maj" ? "" : k}`;
const loopOf = (home: Spelled): [Spelled, Kind][] => [
  [home, "m"],
  [spellAbove(home, 6, 10), "maj"],
  [spellAbove(home, 5, 8), "maj"],
  [spellAbove(home, 4, 7), "7"],
];
const parseChord = (s: string): [Spelled, Kind] => {
  const k: Kind = s.endsWith("maj7") ? "maj7" : s.endsWith("m7") ? "m7" : s.endsWith("m") ? "m" : s.endsWith("7") ? "7" : "maj";
  return [sp(k === "maj" ? s : s.slice(0, -k.length)), k];
};

const STYLES: Record<string, { clave: boolean; why: string }> = {
  salsa: { clave: true, why: "Cuban music played by New York bands: in clave." },
  bossa: { clave: false, why: "Brazilian and soft, a guitar pattern where the clave would be: no clave hits." },
  chacha: { clave: true, why: "Cuban, 1950s: in clave." },
  afro: { clave: true, why: "Gillespie and Chano Pozo, New York, 1940s: Manteca, 1947, the first clave standard." },
  tango: { clave: false, why: "Levine lists tango among the Latin music that is not salsa: it has no clave." },
  mambo: { clave: true, why: "The Cuban big-band dance: in clave." },
};
const STYLE_NAME: Record<string, string> = { salsa: "Salsa", bossa: "Bossa nova", chacha: "Cha-cha-chá", afro: "Afro-Cuban jazz", tango: "Tango", mambo: "Mambo" };
const SONGS: Record<string, { title: string; style: string; why: string }> = {
  oye: { title: "Oye Como Va, Tito Puente, 1962", style: "cha-cha-chá", why: "Oye Como Va is a cha-cha-chá, with a block-chord piano figure the whole way." },
  ipanema: { title: "The Girl from Ipanema, Jobim", style: "bossa nova", why: "The Girl from Ipanema is the bossa nova the world knows: soft, no clave hits." },
  corazon: { title: "Mi Corazón Te Llama, Eddie Palmieri", style: "salsa", why: "Palmieri's Mi Corazón Te Llama is Levine's salsa example: a montuno under a New York band." },
  manteca: { title: "Manteca, Gillespie and Chano Pozo, 1947", style: "Afro-Cuban jazz", why: "Manteca is Afro-Cuban jazz: the first tune built on the clave to become a jazz standard." },
  bluebossa: { title: "Blue Bossa, Kenny Dorham, 1963", style: "bossa nova", why: "Kenny Dorham, 1963: a bossa under a minor jazz tune, hard bop and bossa nova blended." },
};

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "clave": {
      // Exercise 1, skill 1, page 1, X1: the five hits as counts.
      const k = a as Clave;
      const right = claveOf(k);
      const threeFirst = k.endsWith("32");
      return {
        prompt: `The ${claveName(k)}: write the five hits, two bars of 4 counted in eighths.`,
        help: threeFirst ? "Three hits in the first bar, two in the second." : "Two hits in the first bar, three in the second.",
        answer: { kind: "seq", tokens: COUNTS, right, labels: threeFirst ? ["bar 1", "", "", "bar 2", ""] : ["bar 1", "", "bar 2", "", ""] },
        why: (g) => {
          if (g.kind === "seq" && g.values.includes("3") && (threeFirst ? g.values.slice(0, 3) : g.values.slice(2)).includes("3"))
            return `The bar with three hits has them on ${(k.startsWith("r") ? THREE_RUMBA : THREE).join(", ")}; it has nothing on 3.`;
          if (g.kind === "seq" && k.startsWith("r") && g.values.includes("4") && !g.values.includes("and of 4")) return "The rumba clave moves the third hit one eighth later, to the and of 4.";
          return `${threeFirst ? "First the three-hit bar" : "First the two-hit bar"}: ${right.slice(0, threeFirst ? 3 : 2).join(", ")}; then ${right.slice(threeFirst ? 3 : 2).join(", ")}.`;
        },
        label: `The ${claveName(k)}`,
        answerText: `${right.slice(0, threeFirst ? 3 : 2).join(", ")}; then ${right.slice(threeFirst ? 3 : 2).join(", ")}`,
      };
    }
    case "differ": {
      // X1: where the son and the rumba clave part.
      return {
        prompt: "Son clave 3-2 against rumba clave 3-2: which hit is different?",
        answer: { kind: "choice", options: ["the first", "the second", "the third", "the fourth"], right: ["the third"], cols: 2 },
        why: () => "The third hit of the three-side moves from 4 to the and of 4. The other four line up.",
        label: "Son against rumba",
        answerText: "the third",
      };
    }
    case "loop": {
      // Exercise 2, skill 5: the Andalusian loop in a minor key.
      const home = sp(a);
      const loop = loopOf(home);
      return {
        prompt: `The loop in ${noteName(home)} minor (1, flat 7, flat 6, major 5): the root of each chord.`,
        help: "Either name of a key is fine.",
        answer: { kind: "notes", notes: loop.map(([r]) => r), labels: ["1", "♭7", "♭6", "5"], anyName: true },
        why: () => `${noteName(home)} minor's 1, flat 7, flat 6 and 5: ${loop.map(([r, k]) => chordName(r, k)).join(", ")}.`,
        label: `The loop in ${noteName(home)} minor`,
        answerText: loop.map(([r, k]) => chordName(r, k)).join(", "),
        sound: loop.flatMap(([r, k]) => stackUp(chordNotes(r, k), 55)),
      };
    }
    case "five": {
      // Exercise 2: the 5 chord of the loop is major.
      const home = sp(a);
      const v = spellAbove(home, 4, 7);
      const right = `${noteName(v)}7`;
      return {
        prompt: `The last chord of the ${noteName(home)} minor loop?`,
        answer: { kind: "choice", options: [right, `${noteName(v)}m7`, `${noteName(v)}m`], right: [right], cols: 3 },
        why: () => `The 5 chord of the loop is major, with its 7th, ${right}: its 3rd, ${noteName(spellAbove(v, 2, 4))}, leans up into ${noteName(home)}.`,
        label: `The 5 chord in ${noteName(home)} minor`,
        answerText: right,
        sound: stackUp(chordNotes(v, "7"), 55),
      };
    }
    case "notes": {
      // Exercise 3, skills 3 and 6, page 2, X3: the notes of a loop chord.
      const [r, k] = parseChord(a);
      const ns = chordNotes(r, k);
      return {
        prompt: `${chordName(r, k)}: its notes, root first. The montuno uses only these.`,
        answer: { kind: "notes", notes: ns },
        why: () => `${chordName(r, k)} is ${said(ns)}.`,
        label: `${chordName(r, k)}: the notes`,
        answerText: said(ns),
        sound: [...stackUp(ns, 48), ...stackUp(ns, 60)],
      };
    }
    case "pattern": {
      // Page 2: the starting montuno, 1 3 5 1, 3 5 1 3, in eighths.
      const [r, k] = parseChord(a);
      const t = chordNotes(r, k).slice(0, 3);
      const ns = [t[0], t[1], t[2], t[0], t[1], t[2], t[0], t[1]];
      return {
        prompt: `The starting montuno on ${chordName(r, k)}: one bar of eighths, as on page 2.`,
        help: "Up the chord and keep going: root, 3rd, 5th, root, then again from the 3rd.",
        answer: { kind: "notes", notes: ns, cols: 4 },
        why: () => `${said(t)} round and round: ${said(ns.slice(0, 4))}, ${said(ns.slice(4))}.`,
        label: `Montuno on ${chordName(r, k)}`,
        answerText: `${said(ns.slice(0, 4))}, ${said(ns.slice(4))}`,
        sound: stackUp(ns.slice(0, 4), 60).concat(stackUp(ns.slice(4), 63)),
      };
    }
    case "outside": {
      // Exercise 3: a montuno keeps to the chord's notes.
      const [r, k] = parseChord(a);
      const ns = chordNotes(r, k);
      const i = Number(b) || 0;
      const outs = [spellAbove(r, 1, 2), spellAbove(r, 3, 5), spellAbove(r, 5, 9), spellAbove(r, 6, k === "7" ? 11 : 10)].filter((x) => !ns.some((n) => pc(n) === pc(x)));
      const wrong = outs[i % outs.length];
      const options = [...ns.slice(0, 3), wrong].map(noteName).sort();
      return {
        prompt: `A montuno on ${chordName(r, k)}: which note does not belong?`,
        answer: { kind: "choice", options, right: [noteName(wrong)], cols: 2 },
        why: () => `${chordName(r, k)} is ${said(ns)}; ${noteName(wrong)} is not one of them.`,
        label: `${chordName(r, k)}: the note outside`,
        answerText: noteName(wrong),
      };
    }
    case "early": {
      // Skill 4, page 2, X3: the next chord arrives early.
      const where = a === "x3" ? "In the ii V I montuno" : "In a salsa montuno";
      return {
        prompt: `${where}, when does the next chord arrive?`,
        answer: { kind: "choice", options: ["on 1", "on 4", "on the and of 4"], right: ["on the and of 4"], cols: 3 },
        why: () => "Early, on the and of 4, an eighth before the bar line. That pull is what makes it salsa.",
        label: "The next chord, early",
        answerText: "on the and of 4",
      };
    }
    case "tenth": {
      // X2: the hands a 10th apart.
      const [r, k] = parseChord(a);
      const third = chordNotes(r, k)[1];
      return {
        prompt: `Hands a 10th apart on ${chordName(r, k)}: the left hand plays ${noteName(r)}. The right hand's note?`,
        help: "An octave plus a 3rd.",
        answer: { kind: "notes", notes: [third] },
        why: (g) =>
          g.kind === "notes" && g.notes.length && pc(g.notes[0]) === pc(r)
            ? "That is an octave. A 10th is the chord's 3rd, an octave higher."
            : `The 3rd of ${chordName(r, k)}, ${noteName(third)}, an octave up.`,
        label: `A 10th on ${chordName(r, k)}`,
        answerText: noteName(third),
        sound: [...stackUp([r], 43), stackUp([r], 43)[0] + 12 + (pc(third) - pc(r) + 12) % 12],
      };
    }
    case "style": {
      // Exercise 4: in clave or not.
      const s = STYLES[a];
      return {
        prompt: `${STYLE_NAME[a]}: built on the clave?`,
        answer: { kind: "choice", options: ["yes", "no"], right: [s.clave ? "yes" : "no"], cols: 2 },
        why: () => s.why,
        label: `${STYLE_NAME[a]}: in clave?`,
        answerText: s.clave ? "yes" : "no",
      };
    }
    case "song": {
      // Skill 7, page 4, X4: which style a record is.
      const s = SONGS[a];
      return {
        prompt: `${s.title}: which style?`,
        answer: { kind: "choice", options: ["salsa", "bossa nova", "cha-cha-chá", "Afro-Cuban jazz"], right: [s.style], cols: 2 },
        why: () => s.why,
        label: `${s.title.split(",")[0]}: the style`,
        answerText: s.style,
      };
    }
  }
  throw new Error(`T27: unknown item ${id}`);
}

const LOOP_C = ["Cm", "B♭", "A♭", "G7"];
const notesOf = (cs: string[]) => cs.map((c) => `notes:${c}`);
const loopChords = (home: string) => loopOf(sp(home)).map(([r, k]) => chordName(r, k));

export const T27: Chapter = {
  id: "t27",
  code: "T27",
  title: "Salsa and Latin Jazz",
  pages: "book pages 245 to 251",
  steps: [
    {
      name: "The pages: the clave, the montuno, the styles",
      blurb: "Page 1's clave both ways round, page 2's loop and starting montuno, page 3's six styles.",
      sheet: ["clave:32", "clave:23", "loop:C", ...notesOf(["Cm", "G7"]), "pattern:Cm", "early:p2", "style:salsa", "style:bossa", "song:bluebossa"],
      pool: [
        "clave:32",
        "clave:23",
        ...["C", "F", "D", "G", "A", "E"].flatMap((h) => [`loop:${h}`, `five:${h}`]),
        ...["Cm", "B♭", "A♭", "Fm"].map((c) => `pattern:${c}`),
        ...Object.keys(STYLES).map((s) => `style:${s}`),
        ...Object.keys(SONGS).map((s) => `song:${s}`),
      ],
      perRound: 8,
    },
    {
      name: "1 Write the clave",
      blurb: "The five hits of 3-2, then 2-3.",
      sheet: ["clave:32", "clave:23"],
    },
    {
      name: "2 The loop in other keys",
      blurb: "F, D, G and A minor: the four chords, and the 5 chord's quality.",
      sheet: ["F", "D", "G", "A"].flatMap((h) => [`loop:${h}`, `five:${h}`]),
      pool: ["C", "F", "D", "G", "A", "E", "B", "B♭"].flatMap((h) => [`loop:${h}`, `five:${h}`]),
      perRound: 6,
    },
    {
      name: "3 A montuno for each chord",
      blurb: "B♭, A♭ and G7: the notes, then the note a montuno leaves out.",
      sheet: [...notesOf(["B♭", "A♭", "G7"]), "pattern:B♭", "outside:B♭:0", "outside:A♭:1", "outside:G7:0"],
      pool: [
        ...["C", "F", "D", "G", "A"].flatMap((h) => notesOf(loopChords(h))),
        ...["Cm", "B♭", "A♭", "Fm", "Dm", "Gm", "F", "E♭"].map((c) => `pattern:${c}`),
        ...["Cm", "B♭", "A♭", "G7", "Fm", "C7", "E♭", "D♭"].flatMap((c) => [0, 1, 2].map((i) => `outside:${c}:${i}`)),
      ],
      perRound: 8,
    },
    {
      name: "4 In clave or not",
      blurb: "Six styles from page 3: yes or no.",
      sheet: ["salsa", "bossa", "chacha", "afro", "tango", "mambo"].map((s) => `style:${s}`),
    },
    {
      name: "5 At the piano",
      blurb: "Written here, played in the lesson: the loop's notes, the chord arriving early, Fm and C7, the loop in F minor.",
      sheet: [...notesOf(LOOP_C), "early:p2", "notes:Fm", "notes:C7", "loop:F"],
      pool: [...notesOf(LOOP_C), ...notesOf(loopChords("F")), "notes:C7", "early:p2", ...["F", "G", "D"].map((h) => `loop:${h}`)],
      perRound: 8,
    },
    {
      name: "X1 The rumba clave",
      blurb: "Extra credit: the third hit moved to the and of 4, both ways round, and where it parts from the son.",
      sheet: ["clave:r32", "clave:r23", "differ:x1"],
    },
    {
      name: "X2 Hands a 10th apart",
      blurb: "Extra credit: the loop with the hands an octave and a 3rd apart.",
      sheet: LOOP_C.map((c) => `tenth:${c}`),
      pool: [...LOOP_C, ...loopChords("F"), ...loopChords("D")].map((c) => `tenth:${c}`),
      perRound: 4,
    },
    {
      name: "X3 A jazz ii V I in clave",
      blurb: "Extra credit: Dm7, G7, Cmaj7 as a montuno, each chord arriving early.",
      sheet: ["notes:Dm7", "notes:G7", "notes:Cmaj7", "early:x3"],
    },
    {
      name: "X4 Blue Bossa, in clave",
      blurb: "Extra credit: Cm7 and Fm7 as a montuno, then say which style the tune was born in.",
      sheet: ["notes:Cm7", "notes:Fm7", "song:bluebossa"],
    },
  ],
  skills: {
    A: ["clave:32", "clave:23", ...notesOf(LOOP_C), "early:p2", "loop:F", "loop:G", "notes:Fm", "notes:C7", ...["oye", "ipanema", "corazon", "manteca"].map((s) => `song:${s}`)],
    B: ["clave:23", "clave:32", ...notesOf(LOOP_C), "early:p2", "loop:D", "loop:A", "notes:Fm", "notes:C7", ...["manteca", "corazon", "oye", "ipanema"].map((s) => `song:${s}`)],
  },
  atLesson:
    "Skill 1 is clapped and skills 2, 3, 4 and 6 are played in the lesson, in time; here you write the hits and the chords. Skill 7 is heard from the records in the lesson; here you name the style from what the sheet says about each one.",
  item,
};
