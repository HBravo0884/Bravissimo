import { mod12, noteName, pc, sameNote, spellAbove, triad, type Spelled } from "../music/triads";
import type { BookItem, BookStep, Chapter, Given } from "./model";
import { majorOf, MAJOR_SEMIS, scaleFrom, sp, stackUp } from "./common";
import { seventh } from "./t08";

/** The Modes (T11), book pages 118 to 146. Answers: Skills Check Key pages 30 to 36. */

export type Mode = "ion" | "dor" | "phr" | "lyd" | "mix" | "aeo" | "loc";
const ORDER: Mode[] = ["ion", "dor", "phr", "lyd", "mix", "aeo", "loc"];
const BRIGHT: Mode[] = ["lyd", "ion", "mix", "dor", "aeo", "phr", "loc"];
export const MODE_NAME: Record<Mode, string> = { ion: "Ionian", dor: "Dorian", phr: "Phrygian", lyd: "Lydian", mix: "Mixolydian", aeo: "Aeolian", loc: "Locrian" };
const SEMIS: Record<Mode, number[]> = {
  ion: [0, 2, 4, 5, 7, 9, 11],
  dor: [0, 2, 3, 5, 7, 9, 10],
  phr: [0, 1, 3, 5, 7, 8, 10],
  lyd: [0, 2, 4, 6, 7, 9, 11],
  mix: [0, 2, 4, 5, 7, 9, 10],
  aeo: [0, 2, 3, 5, 7, 8, 10],
  loc: [0, 1, 3, 5, 6, 8, 10],
};
/** The formulas on the sheet's page 3. */
const FORMULA: Record<Mode, string> = {
  lyd: "1 2 3 ♯4 5 6 7",
  ion: "1 2 3 4 5 6 7",
  mix: "1 2 3 4 5 6 ♭7",
  dor: "1 2 ♭3 4 5 6 ♭7",
  aeo: "1 2 ♭3 4 5 ♭6 ♭7",
  phr: "1 ♭2 ♭3 4 5 ♭6 ♭7",
  loc: "1 ♭2 ♭3 4 ♭5 ♭6 ♭7",
};
const DEGREE: Record<Mode, number> = { ion: 1, dor: 2, phr: 3, lyd: 4, mix: 5, aeo: 6, loc: 7 };
/** The one note that makes the mode, as a degree of the mode, and in words. */
const ONE: Record<Mode, { deg: number; words: string }> = {
  ion: { deg: 4, words: "none: it is the major scale" },
  dor: { deg: 6, words: "the raised 6th" },
  phr: { deg: 2, words: "the flat 2nd" },
  lyd: { deg: 4, words: "the sharp 4th" },
  mix: { deg: 7, words: "the flat 7th" },
  aeo: { deg: 6, words: "the flat 6th" },
  loc: { deg: 5, words: "the flat 5th" },
};
/** What each mode is built from the parallel way. */
const FROM: Record<Mode, "major" | "minor" | "Phrygian"> = { ion: "major", lyd: "major", mix: "major", dor: "minor", phr: "minor", aeo: "minor", loc: "Phrygian" };
/** Vamp chords besides the home chord: degrees of the mode, as triads. */
const VAMP: Record<Mode, number[]> = { ion: [4, 5], dor: [4], phr: [2], lyd: [2], mix: [7], aeo: [6, 7], loc: [] };
const HOME_CHORD: Record<Mode, string> = { ion: "maj7", dor: "m7", phr: "m7", lyd: "maj7", mix: "7", aeo: "m7", loc: "m7♭5" };

export const modeOf = (home: Spelled, m: Mode) => scaleFrom(home, SEMIS[m]);
export const parentOf = (home: Spelled, m: Mode) => {
  const d = DEGREE[m];
  return d === 1 ? home : spellAbove(home, 8 - d, 12 - MAJOR_SEMIS[d - 1]);
};
const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const notesOf = (s: string) => s.split("-").map(sp);
const ORD = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th"];
/** Which mode seven (or eight) notes from a home make. */
function identify(ns: Spelled[]): Mode | undefined {
  const semis = ns.slice(0, 7).map((n) => mod12(pc(n) - pc(ns[0])));
  return ORDER.find((m) => SEMIS[m].every((x, i) => x === semis[i]));
}
const L7 = ["1", "2", "3", "4", "5", "6", "7"];

function modeWhy(home: Spelled, m: Mode, ns: Spelled[]) {
  return (g: Given) => {
    if (g.kind !== "notes" || g.notes.length !== 7) return "";
    const i = ns.findIndex((n, k) => !sameNote(n, g.notes[k]));
    if (i < 0) return "";
    if (pc(g.notes[i]) === pc(ns[i])) return `Every letter once: the ${ORD[i]} note takes the letter ${ns[i].letter}.`;
    return `Check the ${ORD[i]}. ${MODE_NAME[m]} is ${FORMULA[m]}: compare each note with ${noteName(home)} major.`;
  };
}

function item(id: string): BookItem {
  const [kind, a, b, c] = id.split(":");
  switch (kind) {
    case "parent": {
      const home = sp(a);
      const m = b as Mode;
      const p = parentOf(home, m);
      return {
        prompt: `${noteName(home)} ${MODE_NAME[m]}: its parent major?`,
        help: m === "ion" ? "Ionian is the major scale itself." : `${MODE_NAME[m]} sits on degree ${DEGREE[m]}.`,
        answer: { kind: "notes", notes: [p] },
        why: (g) => {
          const x = g.kind === "notes" && g.notes.length === 1 ? g.notes[0] : null;
          if (x && sameNote(x, home) && m !== "ion") return `That reads ${noteName(home)} as degree 1. ${MODE_NAME[m]} sits on degree ${DEGREE[m]}: find the major scale whose ${ORD[DEGREE[m] - 1]} note is ${noteName(home)}.`;
          if (m === "ion") return "Ionian is the major scale itself, so its parent starts on the same home note.";
          return `Find the major scale whose ${ORD[DEGREE[m] - 1]} note is ${noteName(home)}.`;
        },
        label: `Parent of ${noteName(home)} ${MODE_NAME[m]}`,
        answerText: `${noteName(p)} major`,
        sound: stackUp(majorOf(p), 60),
      };
    }
    case "mode": {
      const home = sp(a);
      const m = b as Mode;
      const ns = modeOf(home, m);
      return {
        prompt: `${noteName(home)} ${MODE_NAME[m]}: the seven notes, from home.`,
        help: c === "par" ? (FROM[m] === "Phrygian" ? "From Phrygian on the same home, lower one note." : `From ${noteName(home)} ${FROM[m]}, change one note.`) : undefined,
        answer: { kind: "notes", notes: ns, labels: L7 },
        why: modeWhy(home, m, ns),
        label: `${noteName(home)} ${MODE_NAME[m]}`,
        sound: stackUp([...ns, home], 60),
      };
    }
    case "isit": {
      // Exercises 1c to 7c: is this scale the chapter's mode?
      const ns = notesOf(a);
      const m = b as Mode;
      const real = identify(ns)!;
      const yes = real === m;
      return {
        prompt: `${said(ns)}: is it ${MODE_NAME[m]}?`,
        answer: { kind: "choice", options: [`Yes, ${MODE_NAME[m]}`, "No"], right: [yes ? `Yes, ${MODE_NAME[m]}` : "No"], cols: 2 },
        why: () => {
          if (yes) return `Every degree fits ${MODE_NAME[m]}, ${FORMULA[m]}.`;
          const want = modeOf(ns[0], m);
          const i = want.findIndex((n, k) => !sameNote(n, ns[k]));
          return `${MODE_NAME[m]} on ${noteName(ns[0])} has ${noteName(want[i])} as its ${ORD[i]}; this scale has ${noteName(ns[i])}.`;
        },
        label: `${MODE_NAME[m]}? ${said(ns.slice(0, 3))}...`,
        answerText: yes ? `Yes, ${MODE_NAME[m]}` : `No: ${noteName(ns[0])} ${MODE_NAME[real]}`,
        sound: stackUp(ns, 60),
      };
    }
    case "vamp": {
      // Exercises 1d to 7d: the home chord and the vamp's chords.
      const home = sp(a);
      const m = b as Mode;
      const k = Number(c);
      const ms = modeOf(home, m);
      let ns: Spelled[];
      let name: string;
      if (k === 0) {
        ns = [0, 2, 4, 6].map((i) => ms[i]);
        name = `${noteName(home)}${HOME_CHORD[m]}`;
      } else if (m === "loc") {
        // The ii V i in the minor a step below: V7 with the raised 7th, then i.
        const minorHome = spellAbove(home, 6, 10);
        const five = spellAbove(home, 3, 5);
        ns = k === 1 ? seventh(five, "dom7") : triad(minorHome, "min");
        name = k === 1 ? `${noteName(five)}7` : `${noteName(minorHome)} minor`;
      } else {
        const d = VAMP[m][k - 1];
        ns = [0, 2, 4].map((i) => ms[(d - 1 + i) % 7]);
        name = `${noteName(ns[0])} chord`;
      }
      return {
        prompt: m === "loc" && k > 0 ? `${noteName(home)}m7♭5 as the 2 of a minor 2-5-1: write the ${k === 1 ? "5 chord" : "1 chord"}, ${name}.` : `${noteName(home)} ${MODE_NAME[m]}: write ${k === 0 ? "the home chord" : "the vamp's"} ${name}.`,
        answer: { kind: "notes", notes: ns, labels: ns.length === 4 ? ["root", "3", "5", "7"] : ["root", "3", "5"] },
        why: () =>
          m === "loc" && k > 0
            ? "Its minor key is a whole step below the chord's root. The 5 chord there takes the raised 7th, so it is a dominant 7."
            : `Take every other note of ${noteName(home)} ${MODE_NAME[m]} (${said(ms)}), starting on ${noteName(ns[0])}.`,
        label: `${name} in ${noteName(home)} ${MODE_NAME[m]}`,
        sound: stackUp(ns, 55),
      };
    }
    case "which": {
      // Exercise 3, skill 5: name the mode.
      const ns = notesOf(a);
      const m = identify(ns)!;
      return {
        prompt: `${said(ns)}: which mode?`,
        help: `Home is ${noteName(ns[0])}.`,
        answer: { kind: "choice", options: ORDER.map((x) => MODE_NAME[x]), right: [MODE_NAME[m]], cols: 2 },
        why: () => `Write the degrees against ${noteName(ns[0])} major (${said(majorOf(ns[0]))}), then match a formula: a raised 6th is Dorian, a natural 6th with a flat 3rd. Natural minor has a flat 6th.`,
        label: `Which mode: ${said(ns.slice(0, 3))}...`,
        answerText: `${noteName(ns[0])} ${MODE_NAME[m]}`,
        sound: stackUp([...ns, ns[0]], 60),
      };
    }
    case "chordmode": {
      // Exercise 4 and skill 6: the mode for a chord of C major.
      const deg = ["C", "D", "E", "F", "G", "A", "B"].indexOf(a[0]);
      const m = ORDER[deg];
      return {
        prompt: `In C major, ${a}: which mode?`,
        answer: { kind: "choice", options: ORDER.map((x) => MODE_NAME[x]), right: [MODE_NAME[m]], cols: 2 },
        why: () => "Find the chord's degree in C major: 2 is Dorian, 3 Phrygian, 4 Lydian, 5 Mixolydian, 6 Aeolian, 7 Locrian.",
        label: `Mode for ${a}`,
      };
    }
    case "onenote": {
      const deg = ["C", "D", "E", "F", "G", "A", "B"].indexOf(a[0]);
      const m = ORDER[deg];
      const home = sp(a[0]);
      const note = modeOf(home, m)[ONE[m].deg - 1];
      return {
        prompt: `${a} in C major is ${noteName(home)} ${MODE_NAME[m]}. Its one note?`,
        help: `The note that makes it ${MODE_NAME[m]}: ${ONE[m].words}.`,
        answer: { kind: "notes", notes: [note] },
        why: () => `Count ${ONE[m].words.replace("the ", "")} up from ${noteName(home)} in C major's notes.`,
        label: `One note of ${noteName(home)} ${MODE_NAME[m]}`,
        sound: stackUp([home, note], 60),
      };
    }
    case "oneoff": {
      // Skill 3: build it the parallel way; which note changes?
      const home = sp(a);
      const m = b as Mode;
      const note = modeOf(home, m)[ONE[m].deg - 1];
      return {
        prompt: `${noteName(home)} ${MODE_NAME[m]} from ${noteName(home)} ${FROM[m]}: which note changes, and to what?`,
        answer: { kind: "notes", notes: [note] },
        why: () => `${MODE_NAME[m]} is ${FROM[m]} with ${ONE[m].words}. Find that degree on ${noteName(home)}.`,
        label: `${noteName(home)} ${MODE_NAME[m]}, the parallel way`,
        sound: stackUp([...modeOf(home, m), home], 60),
      };
    }
    case "order": {
      // Skills 1 and 4, exercise 2: the seven in order.
      const list = a === "deg" ? ORDER : a === "degdown" ? [...ORDER].reverse() : a === "bright" ? BRIGHT : [...BRIGHT].reverse();
      const prompts: Record<string, string> = {
        deg: "The seven modes in order, degree 1 to 7.",
        degdown: "The seven modes from Locrian back to Ionian.",
        bright: "On C, brightest first.",
        dark: "On C, darkest first.",
      };
      return {
        prompt: prompts[a],
        answer: { kind: "seq", tokens: ORDER.map((x) => MODE_NAME[x]), right: list.map((x) => MODE_NAME[x]), labels: a.startsWith("deg") ? list.map((x) => String(DEGREE[x])) : L7 },
        why: () => (a.startsWith("deg") ? "Ionian on 1, then Dorian, Phrygian, Lydian, Mixolydian, Aeolian, Locrian." : "Going darker, one note drops a half step each time. Lydian, with its raised 4th, is the brightest; Locrian, with its lowered 5th, the darkest."),
        label: prompts[a],
      };
    }
    case "hear": {
      // Skill 7: C major, then a mode on C.
      const m = a as Mode;
      const c4 = sp("C");
      return {
        prompt: "C major, then a mode on C. Which mode?",
        help: "Listen for the one note that moved.",
        show: { play: { midis: [...stackUp([...majorOf(c4), c4], 60), ...stackUp([...modeOf(c4, m), c4], 60)], stagger: 0.24 } },
        answer: { kind: "choice", options: ORDER.map((x) => MODE_NAME[x]), right: [MODE_NAME[m]], cols: 2 },
        why: () => "Sing along with the major scale, then hear which step is higher or lower the second time.",
        label: `Hear it (${MODE_NAME[m]})`,
      };
    }
    case "degree": {
      const m = a as Mode;
      return {
        prompt: `${MODE_NAME[m]} sits on which degree of its parent?`,
        answer: { kind: "number", n: DEGREE[m], from: 1, to: 7 },
        why: () => "Ionian 1, Dorian 2, Phrygian 3, Lydian 4, Mixolydian 5, Aeolian 6, Locrian 7.",
        label: `Degree of ${MODE_NAME[m]}`,
      };
    }
    case "itsnote": {
      const m = a as Mode;
      const opts = (["dor", "phr", "lyd", "mix", "aeo", "loc"] as Mode[]).map((x) => ONE[x].words);
      return {
        prompt: `${MODE_NAME[m]}: its one note?`,
        answer: { kind: "choice", options: opts, right: [ONE[m].words], cols: 2 },
        why: () => `${MODE_NAME[m]} is ${FORMULA[m]}. Compare it with the major or minor on the same home.`,
        label: `One note of ${MODE_NAME[m]}`,
      };
    }
    case "itschord": {
      const m = a as Mode;
      return {
        prompt: `${MODE_NAME[m]}: the chord on its home?`,
        answer: { kind: "choice", options: ["maj7", "7", "m7", "m7♭5"], right: [HOME_CHORD[m]], cols: 2 },
        why: () => `Stack 1, 3, 5 and 7 of ${FORMULA[m]}.`,
        label: `Home chord of ${MODE_NAME[m]}`,
      };
    }
    case "differ":
      return {
        prompt: "E Phrygian, E Dorian, E Aeolian: where do they differ?",
        answer: { kind: "choice", options: ["the 2nd and the 6th", "the 3rd and the 7th", "the 4th and the 5th", "only the 2nd"], right: ["the 2nd and the 6th"], cols: 2 },
        why: () => "Line them up note by note: Phrygian has F where the other two have F♯, and Dorian has C♯ where the other two have C.",
        label: "Where the three differ",
      };
    case "tw": {
      // X4: which notes of Twinkle change in a mode on C.
      const m = a as Mode;
      const changed = [1, 2, 3, 4, 5, 6].map((d) => modeOf(sp("C"), m)[d - 1]).filter((n, i) => !sameNote(n, majorOf(sp("C"))[i]));
      return {
        prompt: `Twinkle in C ${MODE_NAME[m]}: which notes change?`,
        help: "The tune uses degrees 1 to 6. Write the new notes.",
        answer: { kind: "notes", notes: changed, anyOrder: true },
        why: () => `C ${MODE_NAME[m]} is ${said(modeOf(sp("C"), m))}. Compare degrees 1 to 6 with C major.`,
        label: `Twinkle in C ${MODE_NAME[m]}`,
      };
    }
    case "twsame":
      return {
        prompt: "Besides Ionian, which mode leaves Twinkle exactly as it was?",
        answer: { kind: "choice", options: ["Lydian", "Mixolydian", "Dorian", "Phrygian"], right: ["Mixolydian"], cols: 2 },
        why: () => "Twinkle never uses the 7th. Which mode changes only the 7th?",
        label: "The mode that leaves Twinkle alone",
      };
  }
  throw new Error(`T11: unknown item ${id}`);
}

/* ------------------------------ the seven chapters ------------------------------ */

const CHAPTER_ROWS: Record<Mode, { a: string[]; b: string[]; c: string[]; d: string[] }> = {
  ion: {
    a: ["F", "D", "B♭"],
    b: ["C:lyd", "C:mix", "G:lyd"],
    c: ["G A B C D E F♯ G", "G A B C D E F G", "D E F♯ G A B C♯ D", "F G A B C D E F", "F G A B♭ C D E F", "A B C♯ D E F♯ G A"],
    d: ["C", "F", "G"],
  },
  dor: {
    a: ["G", "B", "F"],
    b: ["A:dor", "D:dor", "F:dor"],
    c: ["G A B♭ C D E F G", "G A B♭ C D E♭ F G", "E F♯ G A B C♯ D E", "E F G A B C D E", "C D E♭ F G A B♭ C", "D E F G A B♭ C D"],
    d: ["D", "E", "G"],
  },
  phr: {
    a: ["B", "D", "F♯"],
    b: ["E:phr", "A:phr", "C:phr"],
    c: ["A B♭ C D E F G A", "A B C D E F G A", "B C D E F♯ G A B", "E F♯ G A B C♯ D E", "G A♭ B♭ C D E♭ F G", "B C D E F G A B"],
    d: ["E", "A", "D"],
  },
  lyd: {
    a: ["C", "D", "B♭"],
    b: ["F:lyd", "G:lyd", "E♭:lyd"],
    c: ["C D E F♯ G A B C", "C D E F G A B C", "G A B C♯ D E F♯ G", "D E F♯ G A B C D", "B♭ C D E F G A B♭", "F G A B♭ C D E F"],
    d: ["F", "G", "C"],
  },
  mix: {
    a: ["A", "C", "F"],
    b: ["G:mix", "D:mix", "B♭:mix"],
    c: ["D E F♯ G A B C D", "D E F♯ G A B C♯ D", "A B C♯ D E F♯ G A", "G A B C♯ D E F♯ G", "F G A B♭ C D E♭ F", "C D E F G A B C"],
    d: ["G", "D", "C"],
  },
  aeo: {
    a: ["D", "G", "C"],
    b: ["A:aeo", "E:aeo", "C:aeo"],
    c: ["E F♯ G A B C D E", "E F♯ G A B C♯ D E", "D E F G A B♭ C D", "D E♭ F G A B♭ C D", "G A B♭ C D E♭ F G", "A B C D E F♯ G A"],
    d: ["A", "E", "D"],
  },
  loc: {
    a: ["F♯", "D", "A"],
    b: ["E:loc", "B:loc", "C:loc"],
    c: ["E F G A B♭ C D E", "E F G A B C D E", "F♯ G A B C D E F♯", "B C D E F♯ G A B", "A B♭ C D E♭ F G A", "A B C D E F G A"],
    d: ["B", "E", "A"],
  },
};
const POOL_HOMES = ["C", "D", "E", "F", "G", "A", "B", "B♭", "E♭", "F♯"];
/** Parents up to six sharps or flats, so no pool home asks for C♯ or C♭ major. */
const EASY_PARENTS = new Set(["C", "G", "D", "A", "E", "B", "F♯", "F", "B♭", "E♭", "A♭", "D♭", "G♭"]);
const ok = (home: string, m: Mode) => EASY_PARENTS.has(noteName(parentOf(sp(home), m)));
const vampIds = (home: string, m: Mode) => [0, ...(m === "loc" ? [1, 2] : VAMP[m].map((_, i) => i + 1))].map((k) => `vamp:${home}:${m}:${k}`);

function chapterStep(m: Mode, n: number): BookStep {
  const r = CHAPTER_ROWS[m];
  const sheet = [
    ...r.a.flatMap((h) => [`parent:${h}:${m}`, `mode:${h}:${m}`]),
    ...r.b.map((x) => `mode:${x}:par`),
    ...r.c.map((s) => `isit:${s.split(" ").join("-")}:${m}`),
    ...r.d.flatMap((h) => vampIds(h, m)),
  ];
  const homes = POOL_HOMES.filter((h) => ok(h, m));
  const pool = [
    ...homes.flatMap((h) => [`parent:${h}:${m}`, `mode:${h}:${m}`]),
    ...r.c.map((s) => `isit:${s.split(" ").join("-")}:${m}`),
    ...homes.slice(0, 6).flatMap((h) => vampIds(h, m)),
  ];
  return {
    name: `Chapter ${n}: ${MODE_NAME[m]} (${n}a to ${n}d)`,
    blurb: `Find the parent, build it from one note away, is it ${MODE_NAME[m]}?, the chord and the vamp.`,
    sheet,
    pool,
    perRound: 10,
  };
}

const EX3 = ["G A B C D E F", "E F♯ G A B C♯ D", "A B♭ C D E F G", "F G A B C D E", "C D E♭ F G A♭ B♭", "B C D E F G A"];
const whichPool = POOL_HOMES.flatMap((h) => ORDER.filter((m) => ok(h, m)).map((m) => `which:${modeOf(sp(h), m).map(noteName).join("-")}`));
const CHORDS = ["Dm7", "G7", "Em7", "Fmaj7", "Am7", "Bm7♭5"];

export const T11: Chapter = {
  id: "t11",
  code: "T11",
  title: "The Modes",
  pages: "book pages 118 to 146",
  steps: [
    ...ORDER.map((m, i) => chapterStep(m, i + 1)),
    {
      name: "1 The relative way: find the parent",
      blurb: "D Mixolydian, G Dorian, A Phrygian, C Lydian: the parent and the seven notes.",
      sheet: ["D:mix", "G:dor", "A:phr", "C:lyd"].flatMap((x) => [`parent:${x}`, `mode:${x}`]),
      pool: POOL_HOMES.flatMap((h) => ORDER.filter((m) => m !== "ion" && ok(h, m)).flatMap((m) => [`parent:${h}:${m}`, `mode:${h}:${m}`])),
      perRound: 8,
    },
    {
      name: "2 The parallel way: one note changes",
      blurb: "Four modes on D, then the seven on C, brightest first.",
      sheet: ["D:lyd", "D:mix", "D:dor", "D:phr"].map((x) => `mode:${x}:par`).concat("order:bright"),
      pool: ["C", "D", "E", "F", "G", "A"].flatMap((h) => (["lyd", "mix", "dor", "phr"] as Mode[]).map((m) => `mode:${h}:${m}:par`)).concat("order:bright", "order:dark"),
      perRound: 6,
    },
    {
      name: "3 Which mode is it?",
      blurb: "Six scales, each from its home.",
      sheet: EX3.map((s) => `which:${s.split(" ").join("-")}`),
      pool: whichPool,
      perRound: 8,
    },
    {
      name: "4 The mode for the chord",
      blurb: "Six chords of C major: the mode, then its one note.",
      sheet: CHORDS.flatMap((c) => [`chordmode:${c}`, `onenote:${c}`]),
    },
    {
      name: "X1 Harder homes",
      blurb: "Extra credit: E♭ Lydian, F♯ Dorian, B♭ Mixolydian.",
      sheet: ["E♭:lyd", "F♯:dor", "B♭:mix"].flatMap((x) => [`parent:${x}`, `mode:${x}`]),
      pool: ["E♭:lyd", "F♯:dor", "B♭:mix", "A♭:lyd", "C♯:dor", "E♭:mix", "B:dor", "F♯:aeo", "C♯:phr"].flatMap((x) => [`parent:${x}`, `mode:${x}`]),
      perRound: 6,
    },
    {
      name: "X2 One chord, three modes",
      blurb: "Extra credit: E Phrygian, E Dorian, E Aeolian, and where they differ.",
      sheet: ["mode:E:phr", "mode:E:dor", "mode:E:aeo", "differ"],
    },
    {
      name: "X4 One tune, every mode",
      blurb: "Extra credit: Twinkle in C Lydian, Dorian and Phrygian.",
      sheet: ["tw:lyd", "tw:dor", "tw:phr", "twsame"],
    },
  ],
  skills: {
    A: [
      "order:deg",
      ...["E:phr", "E:dor", "D:lyd"].flatMap((x) => [`parent:${x}`, `mode:${x}`]),
      "oneoff:E:dor", "oneoff:D:lyd",
      "order:bright",
      ...["D E F G A B C", "G A B C♯ D E F♯", "E F G A B C D", "A B C♯ D E F♯ G"].map((s) => `which:${s.split(" ").join("-")}`),
      ...["Dm7", "G7", "Fmaj7", "Bm7♭5"].flatMap((c) => [`chordmode:${c}`, `onenote:${c}`]),
      ...(["lyd", "mix", "dor", "phr"] as Mode[]).map((m) => `hear:${m}`),
      ...(["dor", "lyd", "loc"] as Mode[]).flatMap((m) => [`degree:${m}`, `itsnote:${m}`, `itschord:${m}`]),
    ],
    B: [
      "order:degdown",
      ...["B:loc", "G:phr", "F:mix"].flatMap((x) => [`parent:${x}`, `mode:${x}`]),
      "oneoff:G:phr", "oneoff:F:mix",
      "order:dark",
      ...["C D E F G A B♭", "F G A♭ B♭ C D♭ E♭", "B C D E F G A", "B♭ C D E F G A"].map((s) => `which:${s.split(" ").join("-")}`),
      ...["Em7", "Am7", "G7", "Dm7"].flatMap((c) => [`chordmode:${c}`, `onenote:${c}`]),
      ...(["phr", "lyd", "dor", "mix"] as Mode[]).map((m) => `hear:${m}`),
      ...(["mix", "phr", "aeo"] as Mode[]).flatMap((m) => [`degree:${m}`, `itsnote:${m}`, `itschord:${m}`]),
    ],
  },
  atLesson:
    "Skill 2 is played from the home over a low home note, skill 4 is said aloud with the note that moves each step, and skill 8 adds a song from the mode's chapter; here you write and hear them. The e exercises (at the piano), exercise 5, X2 played over a held E and X3 (the ear drill, a run seen on its screen) are checked in the lesson.",
  item,
};
