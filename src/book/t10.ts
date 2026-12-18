import { keysBetween, mod12, noteName, pc, sameNote, spellAbove, triad, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { chordMidis, chordsOf, sp, stackUp } from "./common";
import { parseSymbol, seventh } from "./t08";

/** Harmonic Function (T10), book pages 97 to 103. Answers: Skills Check Key pages 24 and 25. */

const FAMILIES = ["Tonic", "Subdominant", "Dominant"];
const JOB: Record<string, string> = { Tonic: "home", Subdominant: "away", Dominant: "lean" };
const FAMILY_OF: Record<string, string> = { I: "Tonic", iii: "Tonic", vi: "Tonic", ii: "Subdominant", IV: "Subdominant", V: "Dominant", "vii°": "Dominant" };
const C_CHORDS = chordsOf(sp("C"));
const BLUES = ["C7", "C7", "C7", "C7", "F7", "F7", "C7", "C7", "G7", "F7", "C7", "G7"];
const JAZZ = [...BLUES.slice(0, 8), "Dm7", "G7", "C7", "G7"];
const JOB_OF_CHORD: Record<string, string> = { C7: "home", F7: "away", G7: "lean", Dm7: "away" };
const ORDER_B = [9, 5, 12, 2, 10, 7, 1, 3, 4, 6, 8, 11];
const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const BARS = Array.from({ length: 12 }, (_, i) => String(i + 1));

/** The right-hand shell: the 3rd and the 7th. */
const shellOf = (sym: string) => {
  const { root, s } = parseSymbol(sym);
  const ns = seventh(root, s);
  return [ns[1], ns[3]];
};
const dist = (a: Spelled, b: Spelled) => Math.min(mod12(pc(a) - pc(b)), mod12(pc(b) - pc(a)));

/** Where each finger of one shell goes in the next: the nearest note, each to its own. */
function moves(from: string, to: string): Spelled[] {
  const [a, b] = shellOf(from);
  const [x, y] = shellOf(to);
  return dist(a, x) + dist(b, y) <= dist(a, y) + dist(b, x) ? [x, y] : [y, x];
}

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "fam": {
      // Exercise 1: a chord of C major and its family.
      const c = C_CHORDS.find((x) => x.name === a)!;
      const fam = FAMILY_OF[c.numeral];
      return {
        prompt: `In C major, ${c.name} (${c.numeral}): which family?`,
        answer: { kind: "choice", options: FAMILIES, right: [fam], cols: 3 },
        why: () => "Families come from the table on page 1: tonic I, iii, vi; subdominant ii, IV; dominant V, vii°.",
        label: `Family of ${c.name}`,
        sound: chordMidis(c.root, c.q),
      };
    }
    case "famn": {
      // Skill 1: the family of a numeral.
      const fam = FAMILY_OF[a];
      return {
        prompt: `${a}: which family?`,
        answer: { kind: "choice", options: FAMILIES, right: [fam], cols: 3 },
        why: () => "Tonic is I, iii and vi; subdominant ii and IV; dominant V and vii°.",
        label: `Family of ${a}`,
      };
    }
    case "job":
      return {
        prompt: `The ${a} family: its job?`,
        answer: { kind: "choice", options: ["home", "away", "lean"], right: [JOB[a]], cols: 3 },
        why: () => "Tonic is home, subdominant the step away, dominant the lean back home.",
        label: `${a}'s job`,
      };
    case "standin": {
      // Exercise 1 and skill 1: what can stand in for I or IV.
      const key = sp(a);
      const cs = chordsOf(key);
      const of = cs.find((x) => x.numeral === b)!;
      const right = b === "I" ? [cs[5].name, cs[2].name] : [cs[1].name];
      const options = b === "I" ? [cs[5].name, cs[2].name, cs[3].name, cs[4].name] : [cs[1].name, cs[5].name, cs[4].name, cs[2].name];
      return {
        prompt: `In ${noteName(key)} major, which chord can stand in for ${of.name}?`,
        help: b === "I" ? "Either chord of its family is right." : undefined,
        answer: { kind: "choice", options, right, cols: 2 },
        why: () => `A stand-in is from the same family and shares two notes with ${of.name}: ${b === "I" ? "vi and iii" : "ii"}.`,
        label: `Stand-in for ${of.name}`,
        answerText: right.join(" (or ") + (right.length > 1 ? ")" : ""),
      };
    }
    case "bars": {
      // Exercise 2 and skills 2 and 6: the twelve bars.
      const jazz = a === "jazz";
      const order = a === "B" ? ORDER_B : BARS.map(Number);
      const chart = jazz ? JAZZ : BLUES;
      return {
        prompt: jazz ? "The twelve bars with the jazz bars 9 and 10." : a === "B" ? "The chord in the bars as they come: 9, 5, 12, 2, 10, 7, then the rest." : "The chord in every bar, 1 to 12.",
        answer: { kind: "seq", tokens: jazz ? ["C7", "F7", "G7", "Dm7"] : ["C7", "F7", "G7"], right: order.map((n) => chart[n - 1]), labels: order.map(String) },
        why: () => (jazz ? "Bars 9 and 10 become Dm7 and G7: get ready, lean. The rest stays the blues." : "Four home, two away, two home; then line three: lean, away, home, lean."),
        label: jazz ? "The jazz twelve bars" : a === "B" ? "The twelve bars, mixed" : "The twelve bars",
      };
    }
    case "barjobs":
      return {
        prompt: "The job in every bar, 1 to 12.",
        answer: { kind: "seq", tokens: ["home", "away", "lean"], right: BLUES.map((c) => JOB_OF_CHORD[c]), labels: BARS },
        why: () => "C7 is home, F7 away, G7 the lean. Line three: lean, away, home, lean.",
        label: "Jobs in the twelve bars",
      };
    case "turn":
      return {
        prompt: "Which bar is the turnaround, the one you star?",
        answer: { kind: "number", n: 12, from: 1, to: 12 },
        why: () => "The turnaround is the last bar: the lean that sends you back to bar 1.",
        label: "The turnaround",
      };
    case "shell": {
      // Exercise 3, skill 3, X2: the 3rd and the 7th.
      const ns = shellOf(a);
      const { root } = parseSymbol(a);
      return {
        prompt: `${a}: the right-hand shell, 3rd and 7th?`,
        help: `The left hand plays ${noteName(root)}.`,
        answer: { kind: "notes", notes: ns, labels: ["3rd", "7th"] },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 2) return "";
          const ch = seventh(root, parseSymbol(a).s);
          if (sameNote(g.notes[1], ch[2])) return "That is the 5th. The shell skips it: the 3rd and the 7th.";
          return `Spell ${a}: ${said(ch)}. The shell is its second and fourth notes.`;
        },
        label: `Shell of ${a}`,
        sound: [...stackUp([root], 48), ...stackUp(ns, 60)],
      };
    }
    case "gap": {
      const ns = shellOf(a);
      const n = keysBetween(ns[0], ns[1]);
      return {
        prompt: `${a}: keys in between, from the 3rd up to the 7th?`,
        answer: { kind: "number", n, from: 0, to: 11 },
        why: (g) => (g.kind === "number" && g.n === 4 && n === 6 ? "Count up from the 3rd, not down from the 7th." : `Count up from ${noteName(ns[0])} to ${noteName(ns[1])}: only the keys in between.`),
        label: `Gap in ${a}'s shell`,
        sound: stackUp(ns, 60),
      };
    }
    case "tritones":
      return {
        prompt: "Which shells hold a tritone, 5 keys in between?",
        answer: { kind: "choice", options: ["C7, F7 and G7", "C7 and G7 only", "Dm7 only", "All four"], right: ["C7, F7 and G7"], cols: 2 },
        why: () => "Dm7's shell has 6 keys in between. The three blues chords each have 5: a tritone.",
        label: "The tritones",
      };
    case "move": {
      // Exercise 4 and skill 4: shell to shell.
      const [x, y] = shellOf(a);
      const to = moves(a, b);
      return {
        prompt: `${a} to ${b}: where does each finger go?`,
        help: "The nearest note of the new shell: one key, or none.",
        answer: { kind: "notes", notes: to, labels: [`${noteName(x)} to`, `${noteName(y)} to`] },
        why: () => "Move each finger to the closest note of the new shell; don't jump to the new chord's own position.",
        label: `${a} to ${b}`,
        sound: [...stackUp([x, y], 60), ...stackUp(to, 60)],
      };
    }
    case "lean": {
      // Exercise 4 and skill 5: in a V7, the 3rd climbs to home and the 7th falls to home's 3rd.
      const [third, svn] = shellOf(a);
      const { root } = parseSymbol(a);
      const homeRoot = spellAbove(root, 3, 5);
      const homeThird = seventh(homeRoot, "maj7")[1];
      return {
        prompt: `In ${a}, which note climbs to ${noteName(homeRoot)}, and which falls to ${noteName(homeThird)}?`,
        answer: { kind: "notes", notes: [third, svn], labels: [`to ${noteName(homeRoot)}`, `to ${noteName(homeThird)}`] },
        why: () => `${a}'s shell is ${said([third, svn])}. The 3rd sits one key below home; the 7th sits one key above home's 3rd.`,
        label: `Why ${a} leans`,
        sound: [...stackUp([third, svn], 60), ...stackUp([homeRoot, homeThird], 60)],
      };
    }
    case "hear": {
      // Skill 7: home, away or lean, by ear, in C.
      const deg = a === "I" ? 0 : a === "IV" ? 3 : 4;
      const c = C_CHORDS[deg];
      const right = a === "I" ? "home" : a === "IV" ? "away" : "lean";
      return {
        prompt: "First home, then a chord. Its job?",
        help: "Play it again as often as you like.",
        show: { play: { chords: [chordMidis(sp("C"), "maj", 55), chordMidis(c.root, c.q, 53)], stagger: 1.3 } },
        answer: { kind: "choice", options: ["home", "away", "lean"], right: [right], cols: 3 },
        why: () => "Home rests. Away steps off and could go anywhere. The lean wants to go home right now.",
        label: `Hear the job (${a})`,
        answerText: `${right} (${c.name})`,
      };
    }
    case "share": {
      // X1: the notes two chords share.
      const parse = (s: string) => {
        if (s.endsWith("7")) {
          const { root, s: q } = parseSymbol(s);
          return seventh(root, q);
        }
        const c = C_CHORDS.find((x) => x.name === s)!;
        return triad(c.root, c.q);
      };
      const x = parse(a);
      const y = parse(b);
      const shared = x.filter((n) => y.some((m) => sameNote(m, n)));
      return {
        prompt: `${a} and ${b}: which notes do they share?`,
        help: `${shared.length} notes, any order.`,
        answer: { kind: "notes", notes: shared, anyOrder: true },
        why: () => `Spell both first: ${a} is ${said(x)}, ${b} is ${said(y)}.`,
        label: `${a} and ${b} share`,
        sound: stackUp(shared, 60),
      };
    }
    case "fjob": {
      // X2: the blues in F.
      const right = { home: "F7", away: "B♭7", lean: "C7" }[a]!;
      return {
        prompt: `The blues in F: the ${a} chord?`,
        answer: { kind: "choice", options: ["F7", "B♭7", "C7", "G7"], right: [right], cols: 2 },
        why: () => "Home is the key's 1, away its 4, the lean its 5: in F, F7, B♭7 and C7.",
        label: `F blues, ${a}`,
      };
    }
    case "known":
      return {
        prompt: "One of the F shells you already know. Which, and what was its job in C?",
        answer: { kind: "choice", options: ["C7's shell: home in C", "C7's shell: lean in C", "F7's shell: away in C", "B♭7's shell: away in C"], right: ["C7's shell: home in C"], cols: 2 },
        why: () => "E and B♭ is the C7 shell. In C it was home; in F, C7 is the lean.",
        label: "A shell you know",
      };
    case "fall": {
      // X3: the 7th of one chord falls to the 3rd of the next.
      const svn = seventh(parseSymbol(a).root, parseSymbol(a).s)[3];
      const nxt = seventh(parseSymbol(b).root, parseSymbol(b).s)[1];
      return {
        prompt: `${a} to ${b}: the 7th of ${a} falls to which note of ${b}?`,
        answer: { kind: "notes", notes: [svn, nxt], labels: [`7th of ${a}`, `3rd of ${b}`] },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length === 2 && g.notes.some((n) => n.letter === "B" && n.acc === 0) && svn.letter === "B" && svn.acc === -1)
            return "F major keeps its B♭: Gm7 and C7 both have it.";
          return `Spell ${a}; its 7th falls one key to the 3rd of ${b}.`;
        },
        label: `${a} to ${b}, the fall`,
        sound: [...stackUp([svn], 60), ...stackUp([nxt], 59)],
      };
    }
  }
  throw new Error(`T10: unknown item ${id}`);
}

const C_NAMES = C_CHORDS.map((c) => c.name);

export const T10: Chapter = {
  id: "t10",
  code: "T10",
  title: "Harmonic Function",
  pages: "book pages 97 to 103",
  steps: [
    {
      name: "1 Sort the chords into families",
      blurb: "The seven chords of C major, the three jobs, the stand-ins for C and F.",
      sheet: [...C_NAMES.map((n) => `fam:${n}`), ...FAMILIES.map((f) => `job:${f}`), "standin:C:I", "standin:C:IV"],
      pool: [...C_NAMES.map((n) => `fam:${n}`), ...FAMILIES.map((f) => `job:${f}`), "standin:C:I", "standin:C:IV", "standin:G:I", "standin:G:IV", "standin:F:I", "standin:F:IV"],
      perRound: 8,
    },
    {
      name: "2 The twelve bars from memory",
      blurb: "Chord and job in every bar, and the turnaround.",
      sheet: ["bars", "barjobs", "turn"],
      pool: ["bars", "barjobs", "turn", "bars:B", "bars:jazz"],
      perRound: 3,
    },
    {
      name: "3 Shells",
      blurb: "The 3rd and 7th of F7, G7 and Dm7, the gap, the tritones.",
      sheet: ["F7", "G7", "Dm7"].flatMap((c) => [`shell:${c}`, `gap:${c}`]).concat("tritones"),
      pool: ["C7", "F7", "G7", "Dm7", "Cmaj7", "D7", "A7", "Em7", "Am7", "Fmaj7"].flatMap((c) => [`shell:${c}`, `gap:${c}`]),
      perRound: 8,
    },
    {
      name: "4 Two fingers, one step",
      blurb: "Shell to shell, and the two notes of G7 that lean.",
      sheet: ["move:C7:F7", "move:F7:C7", "move:C7:G7", "move:G7:C7", "move:G7:Cmaj7", "lean:G7"],
      pool: ["move:C7:F7", "move:F7:C7", "move:C7:G7", "move:G7:C7", "move:G7:Cmaj7", "move:G7:F7", "move:F7:G7", "move:Dm7:G7", "lean:G7", "lean:D7", "lean:C7"],
      perRound: 6,
    },
    {
      name: "X1 Why a family shares a job",
      blurb: "Extra credit: the notes each pair shares.",
      sheet: ["share:C:Em", "share:F:Dm", "share:G:Bdim", "share:G7:Bdim"],
    },
    {
      name: "X2 The blues in F",
      blurb: "Extra credit: each job's chord and shell, and the shell you know.",
      sheet: ["fjob:home", "shell:F7", "fjob:away", "shell:B♭7", "fjob:lean", "shell:C7", "known"],
    },
    {
      name: "X3 The 7th falls to the 3rd",
      blurb: "Extra credit: the guide tones in two ii V Is.",
      sheet: ["fall:Dm7:G7", "fall:G7:Cmaj7", "fall:Gm7:C7", "fall:C7:Fmaj7"],
      pool: ["fall:Dm7:G7", "fall:G7:Cmaj7", "fall:Gm7:C7", "fall:C7:Fmaj7", "fall:Am7:D7", "fall:D7:Gmaj7", "fall:Em7:A7", "fall:A7:Dmaj7"],
      perRound: 4,
    },
  ],
  skills: {
    A: [
      ...["vi", "V", "ii", "I", "vii°", "IV", "iii"].map((n) => `famn:${n}`), "standin:C:I", "standin:C:IV",
      "bars",
      ...["C7", "F7", "G7", "Dm7", "Cmaj7"].map((c) => `shell:${c}`),
      "move:C7:F7", "move:F7:C7", "move:C7:G7", "move:G7:C7",
      "lean:G7",
      "barjobs",
      ...["I", "IV", "V", "I", "V", "IV"].map((n, i) => `hear:${n}:${i}`),
    ],
    B: [
      ...["IV", "iii", "V", "vi", "I", "vii°", "ii"].map((n) => `famn:${n}`), "standin:G:I", "standin:G:IV",
      "bars:B",
      ...["G7", "Cmaj7", "F7", "C7", "Dm7"].map((c) => `shell:${c}`),
      "move:G7:F7", "move:F7:C7", "move:G7:Cmaj7", "move:C7:F7",
      "lean:D7",
      "bars:jazz",
      ...["V", "I", "IV", "IV", "V", "I"].map((n, i) => `hear:${n}:${i}`),
    ],
  },
  atLesson:
    "Skills 3 to 6 are played at the piano (shells in the right hand, roots in the left, one chorus with no stop) and skill 7 is by ear in the room; here you write and hear them. Exercise 5, X2's chorus in F and X4 (the progression drill, a run seen on its screen) are checked in the lesson.",
  item,
};
