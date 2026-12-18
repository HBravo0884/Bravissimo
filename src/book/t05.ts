import { noteName, pc, triad, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { chordMidis, givenNote, majorOf, sp } from "./common";

/** The 1, 4 and 5 Chords (T05), book pages 55 to 60. Answers: Skills Check Key pages 12 and 13. */

const JOB_DEGREE: Record<string, number> = { "1": 0, "4": 3, "5": 4 };
const major = (root: Spelled) => `${noteName(root)} Major`;
/** The 1, 4 or 5 chord of a key: its root. */
const rootOf = (key: Spelled, job: string) => majorOf(key)[JOB_DEGREE[job]];

const LOOPS: Record<string, string[]> = { "1451": ["1", "4", "5", "1"], "151": ["1", "5", "1"], "14151": ["1", "4", "1", "5", "1"] };

/** Twinkle in C: the parts the sheet asks about, with their notes. */
const TWINKLE: Record<string, { words: string; note: string; jobs: string[] }> = {
  little: { words: "lit-tle", note: "A", jobs: ["4"] },
  howi: { words: "how I", note: "F", jobs: ["4"] },
  wonder: { words: "won-der", note: "E", jobs: ["1"] },
  whatyou: { words: "what you", note: "D", jobs: ["5"] },
};

/** In C major, the chords that hold a note: C in 1 and 4, G in 1 and 5. */
const holders = (note: Spelled) => ["1", "4", "5"].filter((j) => triad(rootOf(sp("C"), j), "maj").some((x) => pc(x) === pc(note)));

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "job": {
      // Exercises 1 and 2, X1, skills 2 to 4: a key's 1, 4 or 5 chord, spelled root first.
      const key = sp(a);
      const root = rootOf(key, b);
      const ns = triad(root, "maj");
      return {
        prompt: `${noteName(key)} major, the ${b} chord: ${major(root)}. Its notes, root first?`,
        answer: { kind: "notes", notes: ns, labels: ["root", "3", "5"] },
        why: (g) => {
          if (g.kind !== "notes") return "";
          if (g.notes.length === 3 && g.notes[1].letter === ns[1].letter && g.notes[1].acc !== ns[1].acc) return `Count the middle note: ${major(root)} has ${noteName(ns[1])}.`;
          return "Every other letter from the root, then count: 3 keys between root and 3, 2 between 3 and 5.";
        },
        label: `${major(root)} (${b} in ${noteName(key)})`,
        sound: chordMidis(root, "maj"),
      };
    }
    case "spell": {
      // Skill 2: spell a major chord.
      const root = sp(a);
      const ns = triad(root, "maj");
      return {
        prompt: `Spell ${major(root)}.`,
        answer: { kind: "notes", notes: ns, labels: ["root", "3", "5"] },
        why: () => "Every other letter from the root, then count: 3 keys between root and 3, 2 between 3 and 5.",
        label: `Spell ${major(root)}`,
        sound: chordMidis(root, "maj"),
      };
    }
    case "which": {
      // Exercise 3 and skill 6: the same chord's job in a key.
      const key = sp(a);
      const chord = sp(b);
      const job = ["1", "4", "5"].find((j) => pc(rootOf(key, j)) === pc(chord))!;
      return {
        prompt: `In ${noteName(key)} major, ${major(chord)} is which chord?`,
        answer: { kind: "choice", options: ["1", "4", "5"], right: [job], cols: 3 },
        why: () => `The job comes from the key, not the letter. Count up the ${noteName(key)} scale from home: ${noteName(chord)} is degree ${JOB_DEGREE[job] + 1}.`,
        label: `${major(chord)} in ${noteName(key)}`,
        sound: chordMidis(chord, "maj"),
      };
    }
    case "both":
      return {
        prompt: "Which two chords are in both C major and G major?",
        answer: { kind: "choice", options: ["C Major and G Major", "F Major and D Major", "C Major and D Major", "F Major and G Major"], right: ["C Major and G Major"], cols: 2 },
        why: () => "List the 1, 4 and 5 of each key, then find the two names on both lists.",
        label: "In both keys",
      };
    case "loop": {
      // Exercise 4 and skill 5: a loop written as chords.
      const key = sp(a);
      const nums = LOOPS[b];
      const right = nums.map((j) => major(rootOf(key, j)));
      const tokens = ["1", "4", "5"].map((j) => major(rootOf(key, j))).sort();
      return {
        prompt: `${nums.join(" ")} in ${noteName(key)} major, as chords.`,
        answer: { kind: "seq", tokens, right, labels: nums },
        why: () => `Use ${noteName(key)} major's own 1, 4 and 5, not another key's.`,
        label: `${nums.join(" ")} in ${noteName(key)}`,
        sound: undefined,
      };
    }
    case "holds": {
      // X2: which of 1, 4 and 5 holds a note of C major.
      const note = sp(a);
      const right = holders(note);
      return {
        prompt: `In C major, which chord holds ${noteName(note)}?`,
        help: right.length > 1 ? "This note sits in two of them: either is right." : undefined,
        answer: { kind: "choice", options: ["1", "4", "5"], right, cols: 3 },
        why: () => "Spell C Major, F Major and G Major, then find the note in them.",
        label: `A chord for ${noteName(note)}`,
        sound: [60 + pc(note)],
      };
    }
    case "tw": {
      const t = TWINKLE[a];
      return {
        prompt: `Twinkle in C: "${t.words}" sings ${t.note}. Which chord goes under it?`,
        answer: { kind: "choice", options: ["1", "4", "5"], right: t.jobs, cols: 3 },
        why: () => `${t.note} lives in only one of C Major, F Major and G Major. Spell all three.`,
        label: `Twinkle, ${t.words}`,
      };
    }
    case "lead": {
      // X3: the leading tone in the 5 chord.
      const key = sp(a);
      const lt = majorOf(key)[6];
      return {
        prompt: `${noteName(key)} major: which note of the 5 chord leans up to home?`,
        answer: { kind: "notes", notes: [lt] },
        why: (g) => {
          const x = givenNote(g);
          if (x && pc(x) === pc(rootOf(key, "5"))) return "That is the 5 chord's root. The note that leans is its middle note, one key below home.";
          return "Degree 7, the leading tone: one key below home, the middle note of the 5 chord.";
        },
        label: `Leading tone in ${noteName(key)}`,
        sound: [60 + pc(lt) - (pc(lt) > pc(key) ? 12 : 0), 60 + pc(key)],
      };
    }
    case "lean": {
      // Skill 7: hear whether the loop stops leaning or landed.
      const key = sp(a);
      const stop = b;
      const order = stop === "1" ? ["1", "4", "5", "1"] : ["1", "4", "1", "5"];
      return {
        prompt: "Listen to the loop. Where does it stop?",
        help: "Play it again as often as you like.",
        show: { play: { chords: order.map((j) => chordMidis(rootOf(key, j), "maj", 55)), stagger: 0.85 } },
        answer: { kind: "choice", options: ["Landed: on 1", "Leaning: on 5"], right: [stop === "1" ? "Landed: on 1" : "Leaning: on 5"], cols: 2 },
        why: () => "Sing home after the last chord. If it wants to move there, it stopped on 5, leaning.",
        label: `Hear the stop (${noteName(key)})`,
      };
    }
  }
  throw new Error(`T05: unknown item ${id}`);
}

export const T05: Chapter = {
  id: "t05",
  code: "T05",
  title: "The 1, 4 and 5 Chords",
  pages: "book pages 55 to 60",
  steps: [
    {
      name: "1 and 2 Build them, root first",
      blurb: "The 4 and 5 of C major; the 1, 4 and 5 of G major.",
      sheet: ["job:C:4", "job:C:5", "job:G:1", "job:G:4", "job:G:5"],
      pool: ["C", "G", "D", "A", "F"].flatMap((k) => ["1", "4", "5"].map((j) => `job:${k}:${j}`)),
      perRound: 6,
    },
    {
      name: "3 Same chord, new job",
      blurb: "The job number in C major and in G major.",
      sheet: ["which:C:C", "which:C:F", "which:C:G", "which:G:G", "which:G:C", "which:G:D", "both"],
      pool: ["which:C:C", "which:C:F", "which:C:G", "which:G:G", "which:G:C", "which:G:D", "which:D:D", "which:D:G", "which:D:A", "both"],
    },
    {
      name: "4 Loops on paper",
      blurb: "1 4 5 1, 1 5 1 and 1 4 1 5 1 in C and G.",
      sheet: ["loop:G:1451", "loop:C:151", "loop:G:151", "loop:C:14151", "loop:G:14151"],
      pool: ["C", "G", "D", "A"].flatMap((k) => ["1451", "151", "14151"].map((l) => `loop:${k}:${l}`)),
      perRound: 5,
    },
    {
      name: "X1 Two more keys: D and A",
      blurb: "Extra credit: their 1, 4 and 5 chords.",
      sheet: ["D", "A"].flatMap((k) => ["1", "4", "5"].map((j) => `job:${k}:${j}`)),
      pool: ["D", "A", "E", "F"].flatMap((k) => ["1", "4", "5"].map((j) => `job:${k}:${j}`)),
      perRound: 6,
    },
    {
      name: "X2 Three chords hold every note",
      blurb: "Extra credit: a chord for each note of C major, and for Twinkle.",
      sheet: [...["C", "D", "E", "F", "G", "A", "B"].map((n) => `holds:${n}`), ...Object.keys(TWINKLE).map((t) => `tw:${t}`)],
    },
    {
      name: "X3 Why the 5 chord leans",
      blurb: "Extra credit: the leading tone in the 5 chord.",
      sheet: ["lead:G", "lead:D"],
      pool: ["C", "G", "D", "A", "F", "E"].map((k) => `lead:${k}`),
      perRound: 4,
    },
  ],
  skills: {
    A: [
      "job:C:1", "job:C:4", "job:C:5", "job:G:1", "job:G:4", "job:G:5",
      "spell:C", "spell:F", "spell:G", "spell:D",
      "loop:C:14151", "loop:G:14151",
      "which:G:C", "which:C:G", "which:C:C", "which:G:G",
      "lean:C:5", "lean:C:1", "lean:G:1", "lean:G:5",
      "holds:A", "holds:D", "holds:E", "holds:F",
      "lead:G", "lead:C",
    ],
    B: [
      "job:G:1", "job:G:4", "job:G:5", "job:C:1", "job:C:4", "job:C:5",
      "spell:D", "spell:G", "spell:F", "spell:C",
      "loop:G:14151", "loop:C:14151",
      "which:C:G", "which:G:C", "which:G:G", "which:C:C",
      "lean:C:1", "lean:C:5", "lean:G:5", "lean:G:1",
      "holds:B", "holds:A", "holds:C", "holds:G",
      "lead:D", "lead:G",
    ],
  },
  atLesson: "Skills 3 and 4 (the chords played in C and in G, in the order I call them) and skill 5 (the loop) are played at the piano; X4 counts a run seen on the drill's screen.",
  item,
};
