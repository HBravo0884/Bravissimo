import { mod12, noteName, pc, spellAbove, triad, type Quality, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { sp, stackUp } from "./common";

/** Upper Structures (T24), book pages 224 to 230. Answers: Skills Check Key pages 57 and 58. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
/** A spelling the letters pad and the piano cannot write by letter: C♭, F♭, E♯, B♯ or a double. */
const odd = (n: Spelled) => Math.abs(n.acc) > 1 || (n.acc === -1 && (n.letter === "C" || n.letter === "F")) || (n.acc === 1 && (n.letter === "E" || n.letter === "B"));

type Kind = "II" | "bVI" | "VI" | "IVm" | "bIII" | "bV";
interface Spec {
  steps: number;
  semis: number;
  q: Quality;
  name: string;
  degrees: string[];
  chord: string;
}
const KIND: Record<Kind, Spec> = {
  II: { steps: 1, semis: 2, q: "maj", name: "II", degrees: ["9", "♯11", "13"], chord: "13♯11" },
  bVI: { steps: 5, semis: 8, q: "maj", name: "♭VI", degrees: ["♭13", "1", "♯9"], chord: "7♯9♭13" },
  VI: { steps: 5, semis: 9, q: "maj", name: "VI", degrees: ["13", "♭9", "3"], chord: "13♭9" },
  IVm: { steps: 3, semis: 6, q: "min", name: "♯IV minor", degrees: ["♯11", "13", "♭9"], chord: "13♭9♯11" },
  bIII: { steps: 2, semis: 3, q: "maj", name: "♭III", degrees: ["♯9", "5", "♭7"], chord: "7♯9" },
  bV: { steps: 4, semis: 6, q: "maj", name: "♭V", degrees: ["♯11", "♭7", "♭9"], chord: "7♭9♯11" },
};
const FOUR: Kind[] = ["II", "bVI", "VI", "IVm"];
const FOUR_NAMES = FOUR.map((k) => KIND[k].name);
const qWord = (q: Quality) => ({ maj: "major", min: "minor", dim: "diminished", aug: "augmented" })[q];

const tritone = (dom: Spelled) => [spellAbove(dom, 2, 4), spellAbove(dom, 6, 10)];
const usRoot = (dom: Spelled, k: Kind) => spellAbove(dom, KIND[k].steps, KIND[k].semis);
const usTriad = (dom: Spelled, k: Kind) => triad(usRoot(dom, k), KIND[k].q);
const usName = (dom: Spelled, k: Kind) => `${noteName(usRoot(dom, k))} ${qWord(KIND[k].q)}`;
const chordOf = (dom: Spelled, k: Kind) => `${noteName(dom)}${KIND[k].chord}`;
/** Left hand low, the triad above it. */
const voicing = (dom: Spelled, k: Kind) => [...stackUp(tritone(dom), 50), ...stackUp(usTriad(dom, k), 62)];
/** Which of the four a triad is over a dominant, by the distance from the root (minor only on the sharp 4). */
const kindFrom = (dom: Spelled, root: Spelled, q: Quality): Kind | null =>
  (FOUR.find((k) => KIND[k].q === q && mod12(pc(root) - pc(dom)) === KIND[k].semis) ?? null) as Kind | null;

/** Chart symbols that call for one structure. */
type Sym = "13s11" | "9s11" | "7s9b13" | "alt" | "13b9" | "7b9s11";
const SYM: Record<Sym, { text: string; kind: Kind }> = {
  "13s11": { text: "13♯11", kind: "II" },
  "9s11": { text: "9♯11", kind: "II" },
  "7s9b13": { text: "7♯9♭13", kind: "bVI" },
  alt: { text: "7alt", kind: "bVI" },
  "13b9": { text: "13♭9", kind: "VI" },
  "7b9s11": { text: "7♭9♯11", kind: "IVm" },
};
const SYM_WHY: Record<Sym, string> = {
  "13s11": "A sharp 11 with the plain 9 and 13: the bright one, II.",
  "9s11": "A sharp 11 with the plain 9: the bright one, II.",
  "7s9b13": "Two bends, the sharp 9 and flat 13: ♭VI holds both.",
  alt: "Altered wants the dark bends, sharp 9 and flat 13: ♭VI.",
  "13b9": "A flat 9 under a plain 13: VI, a major triad a major 6th up.",
  "7b9s11": "A flat 9 and a sharp 11 together: the minor triad a tritone up.",
};

const DEGREE_TOKENS = ["1", "3", "5", "♭7", "♭9", "9", "♯9", "♯11", "♭13", "13"];

/** A voicing to write: the triad, then the left hand's 3rd and 7th. */
function writeVoicing(dom: Spelled, k: Kind, prompt: string, why: (g: Spelled[]) => string, label: string): BookItem {
  const t = usTriad(dom, k);
  const lh = tritone(dom);
  const ns = [...t, ...lh];
  return {
    prompt,
    help: "Three notes of the triad, then the left hand's two. Either name of a key is fine.",
    answer: { kind: "notes", notes: ns, labels: ["triad", "", "", "left hand", ""], anyName: true, cols: 3 },
    why: (g) => (g.kind === "notes" ? why(g.notes) : ""),
    label,
    answerText: `${usName(dom, k)} over ${said(lh)}`,
    sound: voicing(dom, k),
  };
}

function item(id: string): BookItem {
  const [kind, a, b, c] = id.split(":");
  switch (kind) {
    case "tt": {
      // Exercise 1, X1: the dominant's 3rd and 7th.
      const dom = sp(a);
      const ns = tritone(dom);
      return {
        prompt: `${noteName(dom)}7: the 3rd and the 7th, low to high.`,
        answer: { kind: "notes", notes: ns, anyName: ns.some(odd) },
        why: (g) =>
          g.kind === "notes" && g.notes.length === 2 && pc(g.notes[1]) === mod12(pc(dom) + 11)
            ? `A dominant's 7th is flat: ${noteName(ns[1])}, a whole step under ${noteName(dom)}.`
            : `${noteName(dom)}7 is ${noteName(dom)} ${noteName(ns[0])} ${noteName(spellAbove(dom, 4, 7))} ${noteName(ns[1])}: the 3rd and 7th are ${said(ns)}.`,
        label: `${noteName(dom)}7: 3rd and 7th`,
        answerText: said(ns),
        sound: stackUp(ns, 50),
      };
    }
    case "us": {
      // Exercise 1, skill 1, page 2's table: one of the four triads on a dominant.
      const dom = sp(a);
      const k = b as Kind;
      const t = usTriad(dom, k);
      const r = usRoot(dom, k);
      return {
        prompt: `${noteName(dom)}7, US ${KIND[k].name}: the triad, root first.`,
        help: { II: "A whole step above the root, major.", bVI: "A minor 6th above the root (a major 3rd below), major.", VI: "A major 6th above the root, major.", IVm: "A tritone above the root, minor.", bIII: "", bV: "" }[k] + " Either name of a key is fine.",
        answer: { kind: "notes", notes: t, anyName: true },
        why: (g) => {
          if (g.kind !== "notes" || !g.notes.length) return "";
          const got = pc(g.notes[0]);
          if (k === "bVI" && got === mod12(pc(dom) + 4)) return `That is a major 3rd up. ♭VI sits a major 3rd down from ${noteName(dom)}: ${noteName(r)}.`;
          if (got === pc(r)) return `Root ${noteName(r)} is right; the triad is ${qWord(KIND[k].q)}: ${said(t)}.`;
          return `Count from ${noteName(dom)}: ${noteName(r)}. ${usName(dom, k)} is ${said(t)}.`;
        },
        label: `${noteName(dom)}7, US ${KIND[k].name}`,
        answerText: said(t),
        sound: voicing(dom, k),
      };
    }
    case "name": {
      // Exercise 2, skill 3: which structure a triad over a tritone is.
      const dom = sp(a);
      const k = b as Kind;
      const lh = tritone(dom);
      const hear = c === "hear";
      return {
        prompt: hear
          ? `A triad over ${said(lh)}, the 3rd and 7th of ${noteName(dom)}7. Which upper structure?`
          : `${usName(dom, k)} over ${said(lh)}, the 3rd and 7th of ${noteName(dom)}7. Which upper structure?`,
        help: "Count from the dominant's root up to the triad's root.",
        show: hear ? { play: { chords: [voicing(dom, k)] } } : undefined,
        answer: { kind: "choice", options: FOUR_NAMES, right: [KIND[k].name], cols: 2 },
        why: (g) => {
          const r = usRoot(dom, k);
          const up = mod12(pc(r) - pc(dom));
          const span = { 2: "a major 2nd", 6: "a tritone", 8: "a minor 6th", 9: "a major 6th" }[up] ?? "";
          if (g.kind === "choice" && k === "bVI" && g.value === "VI") return `From ${noteName(dom)} up to ${noteName(r)} is 8 half steps, a minor 6th: ♭VI. VI is a major 6th, ${noteName(spellAbove(dom, 5, 9))}.`;
          return `From ${noteName(dom)} up to ${noteName(r)} is ${span}${KIND[k].q === "min" ? ", and the triad is minor" : ""}: US ${KIND[k].name}.`;
        },
        label: `${hear ? "Hear it" : usName(dom, k)} over ${noteName(dom)}7`,
        answerText: `US ${KIND[k].name}`,
        sound: voicing(dom, k),
      };
    }
    case "sym": {
      // Exercise 3, skill 4, page 3's chart: the symbol tells you the triad.
      const dom = sp(a);
      const s = b as Sym;
      const k = SYM[s].kind;
      return writeVoicing(
        dom,
        k,
        `${noteName(dom)}${SYM[s].text} on a chart: the triad to play, then the two left-hand notes.`,
        (g) => {
          const kg = g.length >= 3 ? kindFrom(dom, g[0], pc(g[1]) - pc(g[0]) === 3 || pc(g[1]) - pc(g[0]) === -9 ? "min" : "maj") : null;
          if (s === "alt" && kg === "VI") return `${SYM_WHY[s]} ${usName(dom, "bVI")}, not ${usName(dom, "VI")}.`;
          return `${SYM_WHY[s]} ${usName(dom, k)} over ${said(tritone(dom))}.`;
        },
        `${noteName(dom)}${SYM[s].text}`,
      );
    }
    case "voice": {
      // Skill 2, X1, X2: a named structure on a dominant, both hands.
      const dom = sp(a);
      const k = b as Kind;
      return writeVoicing(
        dom,
        k,
        `${noteName(dom)}7 with US ${KIND[k].name}: the triad, then the left hand's 3rd and 7th.`,
        (g) => {
          if (g.length === 5 && pc(g[3]) === pc(dom)) return `The left hand plays the 3rd and 7th, not the root: ${said(tritone(dom))}.`;
          return `US ${KIND[k].name} on ${noteName(dom)}7 is ${usName(dom, k)}, ${said(usTriad(dom, k))}, over ${said(tritone(dom))}.`;
        },
        `${noteName(dom)}7 with US ${KIND[k].name}`,
      );
    }
    case "brings": {
      // Exercise 4, page 1's table, X3: the triad's notes as degrees of the dominant.
      const dom = sp(a);
      const k = b as Kind;
      const t = usTriad(dom, k);
      return {
        prompt: `${usName(dom, k)} (${said(t)}) over ${noteName(dom)}7: what is each note?`,
        help: "Upstairs numbers: 9, 11 and 13, plain or bent.",
        answer: { kind: "seq", tokens: DEGREE_TOKENS, right: KIND[k].degrees, labels: t.map(noteName) },
        why: () => `Over ${noteName(dom)}: ${t.map((n, i) => `${noteName(n)} is ${KIND[k].degrees[i]}`).join(", ")}. The chord is ${chordOf(dom, k)}.`,
        label: `${usName(dom, k)} over ${noteName(dom)}7`,
        answerText: `${KIND[k].degrees.join(", ")}: ${chordOf(dom, k)}`,
        sound: voicing(dom, k),
      };
    }
    case "makes": {
      // Page 1's table, exercise 4 and X3: the chord a structure makes.
      const dom = sp(a);
      const k = b as Kind;
      const kinds: Kind[] = k === "bIII" || k === "bV" ? ["bIII", "bV", "II", "bVI"] : FOUR;
      return {
        prompt: `${usName(dom, k)} over ${said(tritone(dom))}: which chord does it make?`,
        answer: { kind: "choice", options: kinds.map((x) => chordOf(dom, x)), right: [chordOf(dom, k)], cols: 2 },
        why: () => `Its notes are ${KIND[k].degrees.join(", ")} over ${noteName(dom)}: ${chordOf(dom, k)}.`,
        label: `${usName(dom, k)} over ${noteName(dom)}7 makes`,
        answerText: chordOf(dom, k),
        sound: voicing(dom, k),
      };
    }
    case "tri": {
      // Skill 5: the bare triad by ear.
      const root = sp(a);
      const q = b as Quality;
      return {
        prompt: "A triad. Major, minor, diminished or augmented?",
        show: { play: { chords: [stackUp(triad(root, q), 57)] } },
        answer: { kind: "choice", options: ["major", "minor", "diminished", "augmented"], right: [qWord(q)], cols: 2 },
        why: () =>
          ({
            maj: "Major 3rd, then minor 3rd: major.",
            min: "Minor 3rd, then major 3rd: minor.",
            dim: "Two minor 3rds: diminished.",
            aug: "Two major 3rds: augmented.",
          })[q],
        label: `Hear the triad: ${qWord(q)} on ${noteName(root)}`,
        answerText: qWord(q),
      };
    }
    case "bd": {
      // Skill 6, page 2 and 3: bright into major, dark into minor.
      const dom = sp(a);
      const home = spellAbove(dom, 3, 5);
      const ii = spellAbove(dom, 1, 2);
      const minor = b === "min";
      const right = minor ? "US ♭VI, dark" : "US II, bright";
      const land = minor ? triad(home, "min") : triad(home, "maj");
      return {
        prompt: `${noteName(ii)}m7, ${noteName(dom)}7, then ${noteName(home)}${minor ? " minor" : " major"}. On the ${noteName(dom)}7, which structure?`,
        answer: { kind: "choice", options: ["US II, bright", "US ♭VI, dark"], right: [right], cols: 2 },
        why: () => (minor ? `It lands in ${noteName(home)} minor: the bent notes of ♭VI lean into it.` : `It lands in ${noteName(home)} major: II's plain 9 and 13 keep it bright.`),
        label: `${noteName(dom)}7 into ${noteName(home)}${minor ? " minor" : ""}`,
        answerText: right,
        sound: [...voicing(dom, minor ? "bVI" : "II"), ...stackUp(land, 57)],
      };
    }
    case "inv": {
      // Skill 7, page 2's rule 1: US II turned over.
      const dom = sp(a);
      const pos = Number(b);
      const t = usTriad(dom, "II");
      const ns = [...t.slice(pos), ...t.slice(0, pos)];
      return {
        prompt: pos === 0 ? `US II on ${noteName(dom)}7, root position: bottom to top.` : `US II on ${noteName(dom)}7, turned over to start on ${noteName(ns[0])}: bottom to top.`,
        help: `Left hand ${said(tritone(dom))}; the triad keeps its notes, only the order changes.`,
        answer: { kind: "notes", notes: ns },
        why: () => `${said(t)} turned over from ${noteName(ns[0])}: ${said(ns)}.`,
        label: `US II on ${noteName(dom)}7 from ${noteName(ns[0])}`,
        answerText: said(ns),
        sound: [...stackUp(tritone(dom), 50), ...stackUp(ns, 62)],
      };
    }
    case "twin": {
      // X4: one triad over a tritone two dominants share.
      const dom = sp(a);
      const k = b as Kind;
      const other = spellAbove(dom, 4, 6);
      const r = usRoot(dom, k);
      const ko = kindFrom(other, r, KIND[k].q);
      const otherName = ko ? KIND[ko].name : "";
      return {
        prompt: `${usName(dom, k)} over ${said(tritone(dom))} is US ${KIND[k].name} of ${noteName(dom)}7. ${noteName(other)}7 shares that tritone: what is it there?`,
        answer: { kind: "choice", options: FOUR_NAMES, right: [otherName], cols: 2 },
        why: () => `From ${noteName(other)} up to ${noteName(r)} is ${mod12(pc(r) - pc(other))} half steps: US ${otherName}. The names swap when the root swaps.`,
        label: `${usName(dom, k)} over ${noteName(other)}7`,
        answerText: `US ${otherName}`,
        sound: voicing(dom, k),
      };
    }
  }
  throw new Error(`T24: unknown item ${id}`);
}

const DOMS = ["C", "F", "G", "B♭", "D", "E♭", "A", "E", "A♭", "D♭"];
const four = (d: string) => FOUR.map((k) => `us:${d}:${k}`);

export const T24: Chapter = {
  id: "t24",
  code: "T24",
  title: "Upper Structures",
  pages: "book pages 224 to 230",
  steps: [
    {
      name: "The pages: a triad over a tritone, the four on every dominant, reading the chart",
      blurb: "Page 1's four on C7 and what each brings, page 2's table and rule 1, page 3's symbols.",
      sheet: [...FOUR.map((k) => `brings:C:${k}`), "makes:C:VI", "us:G:II", "us:F:bVI", "us:B♭:VI", "us:D:IVm", "inv:C:1", "sym:C:alt", "sym:C:13b9"],
      pool: [
        ...["C", "F", "G", "B♭"].flatMap((d) => FOUR.flatMap((k) => [`brings:${d}:${k}`, `makes:${d}:${k}`])),
        ...DOMS.flatMap(four),
        ...["C", "F", "G", "D"].flatMap((d) => (Object.keys(SYM) as Sym[]).map((s) => `sym:${d}:${s}`)),
      ],
      perRound: 8,
    },
    {
      name: "1 The four on five dominants",
      blurb: "G7, F7, B♭7, D7 and E♭7: the 3rd and 7th, then the four triads.",
      sheet: ["G", "F", "B♭", "D", "E♭"].flatMap((d) => [`tt:${d}`, ...four(d)]),
      pool: DOMS.flatMap((d) => [`tt:${d}`, ...four(d)]),
      perRound: 8,
    },
    {
      name: "2 Name the structure",
      blurb: "Six triads over a tritone: II, flat VI, VI or sharp IV minor.",
      sheet: ["C:II", "C:bVI", "A:II", "G:bVI", "G:VI", "G:IVm"].map((x) => `name:${x}`),
      pool: DOMS.flatMap((d) => FOUR.map((k) => `name:${d}:${k}`)),
      perRound: 8,
    },
    {
      name: "3 From the symbol",
      blurb: "Six chart symbols: the triad and the two left-hand notes.",
      sheet: ["C:13s11", "G:7s9b13", "F:13b9", "D:7b9s11", "B♭:13s11", "A:alt"].map((x) => `sym:${x}`),
      pool: DOMS.flatMap((d) => (Object.keys(SYM) as Sym[]).map((s) => `sym:${d}:${s}`)),
      perRound: 6,
    },
    {
      name: "4 What the triad brings",
      blurb: "US II on C7, G7, F7 and D7: its notes as degrees, and the chord.",
      sheet: ["C", "G", "F", "D"].map((d) => `brings:${d}:II`),
      pool: DOMS.flatMap((d) => FOUR.map((k) => `brings:${d}:${k}`)),
      perRound: 6,
    },
    {
      name: "5 At the piano",
      blurb: "Written here, played in the lesson: C7 with the four, F7 and G7 the same, US II turned over, bright and dark, then the triads by ear.",
      sheet: [
        ...FOUR.map((k) => `voice:C:${k}`),
        "voice:F:II",
        "voice:G:VI",
        ...[0, 1, 2].map((p) => `inv:C:${p}`),
        "bd:C:maj",
        "bd:C:min",
        "tri:C:maj",
        "tri:D:min",
        "tri:E:dim",
        "tri:F:aug",
      ],
      pool: [
        ...["C", "F", "G"].flatMap((d) => FOUR.map((k) => `voice:${d}:${k}`)),
        ...["C", "F", "G", "B♭", "D"].flatMap((d) => [0, 1, 2].map((p) => `inv:${d}:${p}`)),
        ...["C", "F", "G", "D", "B♭"].flatMap((d) => [`bd:${d}:maj`, `bd:${d}:min`]),
        ...["C", "D", "E", "F", "G", "A"].flatMap((r) => (["maj", "min", "dim", "aug"] as Quality[]).map((q) => `tri:${r}:${q}`)),
      ],
      perRound: 8,
    },
    {
      name: "X1 Round the circle",
      blurb: "Extra credit: US II on six dominants a 4th apart; the tritone moves a half step each time.",
      sheet: ["C", "F", "B♭", "E♭", "A♭", "D♭"].map((d) => `voice:${d}:II`),
      pool: DOMS.map((d) => `voice:${d}:II`),
      perRound: 6,
    },
    {
      name: "X2 Stella, Levine's way",
      blurb: "Extra credit: the A7 with US VI and the F7 with US II.",
      sheet: ["voice:A:VI", "voice:F:II"],
    },
    {
      name: "X3 Two more structures",
      blurb: "Extra credit: E♭ major and G♭ major over C7's tritone, as degrees and as chords.",
      sheet: ["brings:C:bIII", "makes:C:bIII", "brings:C:bV", "makes:C:bV"],
      pool: ["C", "F", "G", "B♭"].flatMap((d) => ["bIII", "bV"].flatMap((k) => [`brings:${d}:${k}`, `makes:${d}:${k}`])),
      perRound: 4,
    },
    {
      name: "X4 The twins share a structure",
      blurb: "Extra credit: A major and E♭ major over B and F, on G7 and on D♭7.",
      sheet: ["twin:G:II", "twin:G:bVI"],
      pool: DOMS.flatMap((d) => [`twin:${d}:II`, `twin:${d}:bVI`]),
      perRound: 4,
    },
  ],
  skills: {
    A: [
      ...["G", "F", "D"].flatMap(four),
      ...["voice:C:II", "voice:C:bVI", "voice:F:VI", "voice:G:IVm"],
      ...["II", "VI", "bVI", "IVm"].map((k) => `name:C:${k}:hear`),
      ...["C:13s11", "G:7s9b13", "F:13b9", "D:7b9s11"].map((x) => `sym:${x}`),
      ...["C:maj", "D:min", "E:dim", "F:aug", "G:min", "A:maj"].map((x) => `tri:${x}`),
      "bd:C:maj",
      "bd:C:min",
      ...[0, 1, 2].map((p) => `inv:C:${p}`),
    ],
    B: [
      ...["B♭", "E♭", "A"].flatMap(four),
      ...["voice:G:II", "voice:G:bVI", "voice:D:VI", "voice:B♭:IVm"],
      ...["bVI", "II", "VI", "IVm"].map((k) => `name:G:${k}:hear`),
      ...["B♭:13s11", "A:alt", "E♭:13b9", "G:7b9s11"].map((x) => `sym:${x}`),
      ...["C:aug", "D:maj", "E:min", "F:dim", "G:maj", "A:min"].map((x) => `tri:${x}`),
      "bd:F:maj",
      "bd:F:min",
      ...[0, 1, 2].map((p) => `inv:F:${p}`),
    ],
  },
  atLesson:
    "Skills 2 and 7 are played in the lesson, in time; here you write the voicings. Skills 3 and 5 are heard here as in the lesson. Skill 6 is said in the lesson; here you choose. Exercise 5 and Extra Credit are played in the lesson; here you write them.",
  item,
};
