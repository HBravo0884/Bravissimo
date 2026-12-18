import { noteName, sameNote, spellAbove, triad, type Spelled } from "../music/triads";
import type { BookItem, Chapter, Given } from "./model";
import { sp, stackUp } from "./common";

/** Sus Chords (T16), book pages 161 to 167. Answers: Skills Check Key pages 39 and 40. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
type Sus = "4" | "2" | "7";
const SUS_NAME: Record<Sus, string> = { "4": "sus4", "2": "sus2", "7": "7sus4" };
const symOf = (root: Spelled, s: Sus) => `${noteName(root)}${SUS_NAME[s]}`;
const fourth = (r: Spelled) => spellAbove(r, 3, 5);
const second = (r: Spelled) => spellAbove(r, 1, 2);
const fifth = (r: Spelled) => spellAbove(r, 4, 7);
const flat7 = (r: Spelled) => spellAbove(r, 6, 10);
function susOf(root: Spelled, s: Sus): Spelled[] {
  if (s === "2") return [root, second(root), fifth(root)];
  if (s === "4") return [root, fourth(root), fifth(root)];
  return [root, fourth(root), fifth(root), flat7(root)];
}
/** The major triad a whole step below the root: the shape played over it. */
const below = (root: Spelled) => spellAbove(root, 6, 10);

/** Any chord this sheet writes, bottom to top: C, Cm, C7, Cmaj7, Csus, Csus4, Csus2, C7sus4, C9sus4, F/G. */
export function chordNotes(sym: string): Spelled[] {
  const slash = sym.split("/");
  if (slash.length === 2) return [sp(slash[1]), ...chordNotes(slash[0])];
  const m = /^([A-G][♯♭]?)(.*)$/.exec(sym)!;
  const r = sp(m[1]);
  switch (m[2]) {
    case "":
      return triad(r, "maj");
    case "m":
      return triad(r, "min");
    case "7":
      return [...triad(r, "maj"), flat7(r)];
    case "sus":
    case "sus4":
      return susOf(r, "4");
    case "sus2":
      return susOf(r, "2");
    case "7sus4":
      return susOf(r, "7");
    case "9sus4":
      return [...susOf(r, "7"), spellAbove(r, 1, 2)];
  }
  throw new Error(`T16: no chord ${sym}`);
}
/** Left hand the bass, low; right hand the rest. */
const voiced = (ns: Spelled[]) => [stackUp([ns[0]], 41)[0], ...stackUp(ns.slice(1), 55)];

function susWhy(root: Spelled, s: Sus, ns: Spelled[]) {
  return (g: Given) => {
    if (g.kind !== "notes" || g.notes.length !== ns.length) return "";
    const third = triad(root, "maj")[1];
    if (g.notes.some((n) => sameNote(n, third))) return `${noteName(third)} is the 3rd: a sus takes it out and puts the ${s === "2" ? "2nd" : "4th"} in its place.`;
    if (s === "7" && !sameNote(g.notes[3], ns[3])) return `The 7 of a 7sus4 is the dominant's flat 7: ${noteName(ns[3])}, a whole step under ${noteName(root)}.`;
    return `${symOf(root, s)} is ${s === "2" ? "1 2 5" : s === "4" ? "1 4 5" : "1 4 5 flat 7"} of ${noteName(root)} major.`;
  };
}

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "sus": {
      // Exercise 1, skill 1, pages 1 and 2: build one.
      const root = sp(a);
      const s = b as Sus;
      const ns = susOf(root, s);
      return {
        prompt: `${symOf(root, s)}: write it, bottom to top.`,
        answer: { kind: "notes", notes: ns, labels: s === "2" ? ["1", "2", "5"] : s === "4" ? ["1", "4", "5"] : ["1", "4", "5", "♭7"] },
        why: susWhy(root, s, ns),
        label: symOf(root, s),
        sound: voiced(ns),
      };
    }
    case "out": {
      // Page 1's What changed: the note a sus takes out.
      const root = sp(a);
      const third = triad(root, "maj")[1];
      return {
        prompt: `${noteName(root)} to ${noteName(root)}sus4 or ${noteName(root)}sus2: which note goes out?`,
        answer: { kind: "notes", notes: [third] },
        why: () => `${noteName(root)} major is ${said(triad(root, "maj"))}. The sus replaces the note that makes it major or minor.`,
        label: `What leaves ${noteName(root)}`,
        answerText: `${noteName(third)}, the 3rd`,
      };
    }
    case "cycle": {
      // Skill 2: sus4, major, sus2, major on one root.
      const root = sp(a);
      const chords = [susOf(root, "4"), triad(root, "maj"), susOf(root, "2"), triad(root, "maj")];
      const names = [`${noteName(root)}sus4`, noteName(root), `${noteName(root)}sus2`, noteName(root)];
      return {
        prompt: `${names.join(", ")}: each chord, bottom to top.`,
        help: "Hear the 3rd leave and come back.",
        answer: { kind: "notes", notes: chords.flat(), labels: names.flatMap((n) => [n, "", ""]), cols: 3 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 12) return "";
          const k = chords.findIndex((c, i) => !c.every((n, j) => sameNote(n, g.notes[i * 3 + j])));
          if (k < 0) return "";
          return `${names[k]} is ${said(chords[k])}: only the middle note changes from row to row.`;
        },
        label: `${noteName(root)}: sus4, major, sus2, major`,
        answerText: chords.map(said).join(", "),
        sound: chords.flatMap(voiced),
      };
    }
    case "name": {
      // Exercise 2: name it from its notes.
      const ns = a.split("-").map(sp);
      const root = ns[0];
      const s: Sus = ns.length === 4 ? "7" : sameNote(ns[1], second(root)) ? "2" : "4";
      const options = [symOf(root, "4"), symOf(root, "2"), symOf(root, "7"), `${noteName(root)}7`];
      return {
        prompt: `${said(ns)}, from its root: its symbol?`,
        answer: { kind: "choice", options, right: [symOf(root, s)], cols: 2 },
        why: () => `Count from ${noteName(root)}: ${noteName(ns[1])} is its ${s === "2" ? "2nd, one step up" : "4th, three letters up"}${s === "7" ? `, and ${noteName(ns[3])} its flat 7` : ""}. No 3rd, so it is a sus.`,
        label: `Name ${said(ns)}`,
        sound: voiced(ns),
      };
    }
    case "below": {
      // Exercise 3, skill 4: the major triad a whole step below the root.
      const root = sp(a);
      const t = triad(below(root), "maj");
      return {
        prompt: `${noteName(root)}7sus4: the major triad a whole step below its root?`,
        help: "Play it over the root and it is the 7sus4 with a 9th on top.",
        answer: { kind: "notes", notes: t, labels: ["root", "3", "5"] },
        why: (g) => {
          const x = g.kind === "notes" && g.notes.length === 3 ? g.notes[0] : null;
          if (x && !sameNote(x, below(root))) return `Count two keys down from ${noteName(root)} to ${noteName(below(root))}, then build its major triad.`;
          return `${noteName(below(root))} major: ${noteName(below(root))}, a major 3rd up, then a minor 3rd.`;
        },
        label: `The triad under ${noteName(root)}7sus4`,
        answerText: `${noteName(below(root))} major: ${said(t)}`,
        sound: voiced([root, ...t]),
      };
    }
    case "resolve": {
      // Exercise 4, skill 5: the 4th falls to the 3rd.
      const root = sp(a);
      const from = fourth(root);
      const to = triad(root, "maj")[1];
      return {
        prompt: `${noteName(root)}7sus4 to ${noteName(root)}7: which note falls, and to what?`,
        answer: { kind: "notes", notes: [from, to], labels: ["falls", "to"] },
        why: () => `${noteName(root)}7sus4 is ${said(susOf(root, "7"))}; ${noteName(root)}7 is ${said([...triad(root, "maj"), flat7(root)])}. One note moves, a half step down.`,
        label: `${noteName(root)}7sus4 to ${noteName(root)}7`,
        answerText: `${noteName(from)} falls to ${noteName(to)}`,
        sound: [...voiced(susOf(root, "7")), ...voiced([root, ...triad(root, "maj").slice(1), flat7(root)])],
      };
    }
    case "hear": {
      // Skill 3: major, sus2 or sus4 by ear.
      const root = sp(b);
      const ns = a === "major" ? triad(root, "maj") : susOf(root, a === "sus2" ? "2" : "4");
      return {
        prompt: "Major, sus2 or sus4?",
        help: "Major has its 3rd; a sus has a gap where the 3rd was.",
        show: { play: { chords: [voiced(ns)], stagger: 1 } },
        answer: { kind: "choice", options: ["major", "sus2", "sus4"], right: [a], cols: 3 },
        why: () => `It was ${noteName(root)}${a === "major" ? "" : a}: ${said(ns)}.`,
        label: `Hear it (${noteName(root)}${a === "major" ? "" : a})`,
        answerText: a,
      };
    }
    case "read": {
      // Skill 6, page 3's chart: play what the symbol says.
      const ns = chordNotes(a);
      const slash = a.includes("/");
      return {
        prompt: `${a} on a chart: the notes, bottom to top.`,
        help: slash ? "The bass note comes after the slash; the triad goes on top." : a.includes("9") ? "The 7sus4 with its 9th on top." : undefined,
        answer: slash ? { kind: "notes", notes: ns, labels: ["bass", "", "", ""] } : { kind: "notes", notes: ns },
        why: () => (slash ? `${a.split("/")[1]} underneath, then ${a.split("/")[0]} major: ${said(ns.slice(1))}.` : `${a}: ${said(ns)}.`),
        label: `Read ${a}`,
        answerText: said(ns),
        sound: voiced(ns),
      };
    }
    case "stay": {
      // Skill 7: resolved or stayed.
      const chain = a.split("-");
      const resolved = b === "resolved";
      return {
        prompt: "A sus chord, then what follows. Resolved or stayed?",
        help: "Resolved: the 4th falls to the 3rd. Stayed: the sus moves as a shape, or just stops.",
        show: { play: { chords: chain.map((s) => voiced(chordNotes(s))), stagger: 1.2 } },
        answer: { kind: "choice", options: ["resolved", "stayed"], right: [b], cols: 2 },
        why: () => `${chain.join(", ")}: ${resolved ? "the sus fell into a chord with its 3rd" : "no 3rd ever arrived"}.`,
        label: `Stay or fall (${chain.join(" ")})`,
        answerText: b,
      };
    }
    case "phryg": {
      // X1: the Phrygian sus, the minor triad a whole step below over the root.
      const root = sp(a);
      const t = triad(below(root), "min");
      return {
        prompt: `The Phrygian sus on ${noteName(root)}: the triad over the low ${noteName(root)}?`,
        help: "Like F A♭ C over G: a minor triad a whole step below the root.",
        answer: { kind: "notes", notes: t, labels: ["root", "3", "5"] },
        why: () => `On G it is F minor; on ${noteName(root)}, count down a whole step to ${noteName(below(root))} and make it minor: its 3rd is the flat 9 of ${noteName(root)}.`,
        label: `Phrygian sus on ${noteName(root)}`,
        answerText: `${noteName(below(root))} minor over ${noteName(root)}: ${said(t)}`,
        sound: voiced([root, ...t]),
      };
    }
    case "turn": {
      // X3: every sus2 is a sus4 on its top note.
      const root = sp(a);
      const top = fifth(root);
      return {
        prompt: `${noteName(root)}sus2 is ${said(susOf(root, "2"))}. It is also which sus4?`,
        answer: { kind: "notes", notes: [top], labels: ["sus4 on"] },
        why: () => `Turn it over: start from the top note, ${noteName(top)}, and read the same three notes as 1 4 5.`,
        label: `${noteName(root)}sus2 turned over`,
        answerText: `${noteName(top)}sus4`,
      };
    }
    case "iiover": {
      // X4: the ii of the key over the V's root.
      const key = sp(a);
      const ii = spellAbove(key, 1, 2);
      const v = fifth(key);
      const right = `${noteName(ii)}m7/${noteName(v)}`;
      const options = [right, `${noteName(spellAbove(v, 1, 2))}m7/${noteName(v)}`, `${noteName(ii)}m7/${noteName(key)}`, `${noteName(key)}maj7/${noteName(v)}`].sort();
      return {
        prompt: `In ${noteName(key)}: the chord over ${noteName(v)} before ${noteName(v)}7 and ${noteName(key)}maj7?`,
        help: "Dm7/G does this in C: the ii and the V at once.",
        answer: { kind: "choice", options, right: [right], cols: 2 },
        why: () => `In C it is Dm7 over G: the key's ii over its V's root. In ${noteName(key)} the ii is ${noteName(ii)}m7 and the V's root is ${noteName(v)}.`,
        label: `ii over V in ${noteName(key)}`,
        sound: voiced([v, ...[ii, spellAbove(ii, 2, 3), spellAbove(ii, 4, 7), spellAbove(ii, 6, 10)]]),
      };
    }
  }
  throw new Error(`T16: unknown item ${id}`);
}

const ROOTS = ["C", "F", "G", "D", "A", "E", "B♭", "E♭", "B"];
const EX2 = ["G C D", "D E A", "A D E G", "F G C", "E A B", "C F G B♭"];
const namePool = ROOTS.flatMap((r) => (["4", "2", "7"] as Sus[]).map((s) => `name:${susOf(sp(r), s).map(noteName).join("-")}`));
const HEAR_A = ["major:C", "sus4:F", "sus2:G", "sus4:D", "major:A", "sus2:E"];
const HEAR_B = ["sus2:D", "major:G", "sus4:C", "major:F", "sus4:A", "sus2:B♭"];

export const T16: Chapter = {
  id: "t16",
  code: "T16",
  title: "Sus Chords",
  pages: "book pages 161 to 167",
  steps: [
    {
      name: "The pages: take the 3rd out",
      blurb: "The three on six roots, the six 7sus4 chords with their triads, and the chart symbols.",
      sheet: [
        ...["F", "G", "D", "A", "E"].flatMap((r) => [`out:${r}`, `sus:${r}:4`, `sus:${r}:2`]),
        ...["G", "C", "D", "A", "F", "E"].flatMap((r) => [`sus:${r}:7`, `below:${r}`, `resolve:${r}`]),
        ...["Csus", "Csus2", "C7sus4", "C9sus4", "B♭/C"].map((x) => `read:${x}`),
      ],
      pool: [...ROOTS.flatMap((r) => [`out:${r}`, `sus:${r}:4`, `sus:${r}:2`, `sus:${r}:7`, `below:${r}`, `resolve:${r}`]), ...["Csus", "Csus2", "C7sus4", "C9sus4", "B♭/C", "F/G", "G9sus4", "D9sus4"].map((x) => `read:${x}`)],
      perRound: 10,
    },
    {
      name: "1 Build the three",
      blurb: "The sus4, the sus2 and the 7sus4 on F, G, D, B♭ and A.",
      sheet: ["F", "G", "D", "B♭", "A"].flatMap((r) => (["4", "2", "7"] as Sus[]).map((s) => `sus:${r}:${s}`)),
      pool: ROOTS.flatMap((r) => (["4", "2", "7"] as Sus[]).map((s) => `sus:${r}:${s}`)),
      perRound: 9,
    },
    {
      name: "2 Name it",
      blurb: "Six chords from their roots: sus4, sus2 or 7sus4.",
      sheet: EX2.map((x) => `name:${x.split(" ").join("-")}`),
      pool: namePool,
      perRound: 8,
    },
    {
      name: "3 The triad a step below",
      blurb: "For six 7sus4 chords, the major triad a whole step below the root.",
      sheet: ["G", "C", "D", "A", "F", "B♭"].map((r) => `below:${r}`),
      pool: ROOTS.map((r) => `below:${r}`),
      perRound: 6,
    },
    {
      name: "4 If it resolves",
      blurb: "Four 7sus4 chords: the note that falls, and where it goes.",
      sheet: ["D", "A", "C", "F"].map((r) => `resolve:${r}`),
      pool: ROOTS.map((r) => `resolve:${r}`),
      perRound: 6,
    },
    {
      name: "5 The cycle and the ear",
      blurb: "Written here, played in the lesson: sus4, major, sus2, major on C, F and G; then major, sus2 or sus4 by ear.",
      sheet: ["cycle:C", "cycle:F", "cycle:G", ...HEAR_A.map((h) => `hear:${h}`)],
      pool: [...["C", "F", "G", "D", "A", "E"].map((r) => `cycle:${r}`), ...ROOTS.flatMap((r) => ["major", "sus2", "sus4"].map((q) => `hear:${q}:${r}`))],
      perRound: 8,
    },
    {
      name: "X1 The Phrygian sus",
      blurb: "Extra credit: the same chord on D.",
      sheet: ["phryg:D"],
      pool: ["D", "G", "A", "E", "C"].map((r) => `phryg:${r}`),
      perRound: 3,
    },
    {
      name: "X3 A sus2 turned over",
      blurb: "Extra credit: the sus4 hiding in Dsus2, Fsus2 and Asus2.",
      sheet: ["D", "F", "A"].map((r) => `turn:${r}`),
      pool: ROOTS.map((r) => `turn:${r}`),
      perRound: 4,
    },
    {
      name: "X4 The ii V in one chord",
      blurb: "Extra credit: the chord that does Dm7/G's job in F and in B♭.",
      sheet: ["F", "B♭"].map((k) => `iiover:${k}`),
      pool: ["C", "F", "B♭", "G", "D", "E♭"].map((k) => `iiover:${k}`),
      perRound: 3,
    },
  ],
  skills: {
    A: [
      ...["F", "D", "A", "E"].flatMap((r) => (["4", "2", "7"] as Sus[]).map((s) => `sus:${r}:${s}`)),
      ...["C", "F", "G"].map((r) => `cycle:${r}`),
      ...HEAR_A.map((h) => `hear:${h}`),
      ...["G", "D", "C"].map((r) => `below:${r}`),
      ...["G", "D", "A"].map((r) => `resolve:${r}`),
      ...["F/G", "C9sus4", "Dsus2", "A7sus4"].map((x) => `read:${x}`),
      "stay:G7sus4-G7-C:resolved",
      "stay:F/G-A♭/B♭:stayed",
      "stay:Csus4-C:resolved",
    ],
    B: [
      ...["G", "B♭", "E♭", "B"].flatMap((r) => (["4", "2", "7"] as Sus[]).map((s) => `sus:${r}:${s}`)),
      ...["G", "C", "F"].map((r) => `cycle:${r}`),
      ...HEAR_B.map((h) => `hear:${h}`),
      ...["A", "F", "E"].map((r) => `below:${r}`),
      ...["C", "F", "E"].map((r) => `resolve:${r}`),
      ...["B♭/C", "G9sus4", "Asus2", "E7sus4"].map((x) => `read:${x}`),
      "stay:Dsus2-D:resolved",
      "stay:G7sus4-F7sus4:stayed",
      "stay:A7sus4-A7-D:resolved",
    ],
  },
  atLesson:
    "Skills 2, 4, 5 and 6 are played with the left hand on the root; here you write the notes. Skills 3 and 7 are heard here; in the lesson they are played live. Exercise 5 and Extra Credit X2 are played in the lesson.",
  item,
};
