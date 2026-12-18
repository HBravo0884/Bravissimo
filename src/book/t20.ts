import { noteName, pc, spellAbove, triad, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { sp, stackUp } from "./common";
import { seventh, symbolOf, type Seventh } from "./t08";
import { plainOf, twinOf } from "./t18";

/** Turnarounds, Intros and Endings (T20), book pages 196 to 202. Answers: Skills Check Key pages 49 and 50. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
type Kind = Seventh | "maj" | "min";
interface Chord {
  root: Spelled;
  k: Kind;
}
const nameOf = (c: Chord) => (c.k === "maj" ? noteName(c.root) : c.k === "min" ? `${noteName(c.root)}m` : symbolOf(c.root, c.k));
const notesOf = (c: Chord) => (c.k === "maj" || c.k === "min" ? triad(c.root, c.k) : seventh(c.root, c.k));
const voiced = (c: Chord) => [stackUp([c.root], 40)[0], ...stackUp(notesOf(c), 55)];

/** The steps of a major key the turnarounds use. */
function steps(key: Spelled) {
  return {
    I: key,
    ii: spellAbove(key, 1, 2),
    iii: spellAbove(key, 2, 4),
    IV: spellAbove(key, 3, 5),
    V: spellAbove(key, 4, 7),
    vi: spellAbove(key, 5, 9),
  };
}

type Shape = "standard" | "ragtime" | "iii" | "twins" | "dameron" | "1645";
const SHAPE_NAME: Record<Shape, string> = {
  standard: "standard",
  ragtime: "ragtime",
  iii: "iii vi ii V",
  twins: "tritone twins",
  dameron: "Tadd Dameron",
  "1645": "1 6 4 5",
};
const SHAPES: Shape[] = ["standard", "ragtime", "iii", "twins", "dameron", "1645"];
const SHAPE_OPTIONS = SHAPES.map((s) => SHAPE_NAME[s]);

/** The five turnarounds of page 2, and the pop cousin, as ex. 4 prints them. */
function shapeChords(shape: Shape, key: Spelled, plainI = false): Chord[] {
  const s = steps(key);
  const I: Chord = { root: s.I, k: plainI ? "maj" : "maj7" };
  switch (shape) {
    case "standard":
      return [I, { root: s.vi, k: "m7" }, { root: s.ii, k: "m7" }, { root: s.V, k: "dom7" }];
    case "ragtime":
      return [I, { root: s.vi, k: "dom7" }, { root: s.ii, k: "dom7" }, { root: s.V, k: "dom7" }];
    case "iii":
      return [{ root: s.iii, k: "m7" }, { root: s.vi, k: "m7" }, { root: s.ii, k: "m7" }, { root: s.V, k: "dom7" }];
    case "twins":
      return [{ root: s.I, k: "maj" }, { root: twinOf(s.vi), k: "dom7" }, { root: s.ii, k: "m7" }, { root: twinOf(s.V), k: "dom7" }];
    case "dameron":
      return [I, { root: spellAbove(key, 2, 3), k: "maj7" }, { root: spellAbove(key, 5, 8), k: "maj7" }, { root: spellAbove(key, 1, 1), k: "maj7" }];
    case "1645":
      return [{ root: s.I, k: "maj" }, { root: s.vi, k: "min" }, { root: s.IV, k: "maj" }, { root: s.V, k: "maj" }];
  }
}
const SHAPE_WHY: Record<Shape, string> = {
  standard: "I vi ii V: home, its shadow, ready, lean.",
  ragtime: "Every chord after home is a dominant, each leaning into the next.",
  iii: "Home is replaced by the iii, so all four fall by 5ths.",
  twins: "The ii stays minor; the two dominants are tritone twins, so the bass slides by half steps.",
  dameron: "Four major sevenths: up a minor 3rd from home, then up a 4th twice; the last sits a half step above home.",
  "1645": "Triads, with IV where the jazz version has ii: the Heart and Soul changes.",
};

function seqItem(prompt: string, right: Chord[], decoys: Chord[], labels: string[], help?: string) {
  const r = right.map(nameOf);
  const tokens = [...new Set([...r, ...decoys.map(nameOf)])].sort();
  return { prompt, help, answer: { kind: "seq" as const, tokens, right: r, labels }, answerText: r.join(" "), sound: right.flatMap(voiced) };
}

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "say": {
      // Exercise 1, skill 1, skill 7's A section, X1: I vi ii V7 in a key.
      const key = sp(a);
      const s = steps(key);
      const right = shapeChords("standard", key);
      const decoys: Chord[] = [{ root: s.vi, k: "dom7" }, { root: s.I, k: "dom7" }, { root: s.ii, k: "dom7" }];
      return {
        ...seqItem(`${noteName(key)} major: I vi ii V7, in order.`, right, decoys, ["I", "vi", "ii", "V7"]),
        why: (g) =>
          g.kind === "seq" && g.values[1] === nameOf(decoys[0])
            ? `The vi of ${noteName(key)} major is minor: ${nameOf(right[1])}, the 6th step with its own 7th.`
            : `Steps 1, 6, 2 and 5 of ${noteName(key)} major with their sevenths: maj7, m7, m7, 7.`,
        label: b === "rc" ? `Rhythm changes A section in ${noteName(key)}` : `Turnaround in ${noteName(key)}`,
      };
    }
    case "bass": {
      // Exercise 1: the four bass notes.
      const key = sp(a);
      const s = steps(key);
      const right = [s.I, s.vi, s.ii, s.V];
      return {
        prompt: `${noteName(key)} major: the bass of I vi ii V7.`,
        help: "It falls round the circle after the first move.",
        answer: { kind: "notes", notes: right, labels: ["I", "vi", "ii", "V7"] },
        why: () => `Steps 1, 6, 2 and 5 of ${noteName(key)} major.`,
        label: `Turnaround bass in ${noteName(key)}`,
        sound: right.map((n) => stackUp([n], 40)[0]),
      };
    }
    case "shells": {
      // Skill 2, page 1: the 3rd and 7th of each chord.
      const key = sp(a);
      const cs = shapeChords("standard", key);
      const sh = cs.map((c) => [notesOf(c)[1], notesOf(c)[3]]);
      return {
        prompt: `${noteName(key)} major, the shells: the 3rd and 7th of ${cs.map(nameOf).join(", ")}.`,
        help: "Each row: the 3rd, then the 7th.",
        answer: { kind: "notes", notes: sh.flat(), labels: cs.flatMap((c) => [nameOf(c), ""]), cols: 2 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 8) return "";
          const k = sh.findIndex((x, i) => x.some((n, j) => pc(n) !== pc(g.notes[i * 2 + j])));
          return k < 0 ? "" : `${nameOf(cs[k])} is ${said(notesOf(cs[k]))}: its 3rd, then its 7th.`;
        },
        label: `Shells in ${noteName(key)} major`,
        answerText: cs.map((c, i) => `${nameOf(c)} ${said(sh[i])}`).join("; "),
        sound: cs.flatMap((c, i) => [stackUp([c.root], 40)[0], ...stackUp(sh[i], 60)]),
      };
    }
    case "rag": {
      // Exercise 2: the ragtime turnaround's roots.
      const key = sp(a);
      const cs = shapeChords("ragtime", key);
      const roots = cs.slice(1).map((c) => c.root);
      return {
        prompt: `${noteName(key)} major, all dominants: ${noteName(key)}, ?7, ?7, ?7.`,
        help: "Steps 6, 2 and 5, each made a dominant 7. Home stays plain.",
        answer: { kind: "notes", notes: roots, labels: ["VI7", "II7", "V7"] },
        why: () => `The same steps as I vi ii V, 6, 2 and 5 of ${noteName(key)}, each a dominant: ${cs.slice(1).map(nameOf).join(", ")}.`,
        label: `Ragtime turnaround in ${noteName(key)}`,
        answerText: [noteName(key), ...cs.slice(1).map(nameOf)].join(" "),
        sound: cs.flatMap(voiced),
      };
    }
    case "twins": {
      // Exercise 3: the twins of the VI7 and the V7.
      const key = sp(a);
      const s = steps(key);
      const cs = shapeChords("twins", key);
      const roots = [cs[1].root, cs[3].root];
      return {
        prompt: `${noteName(key)} major with the twins: ${noteName(key)}, ?7, ${symbolOf(s.ii, "m7")}, ?7.`,
        help: "Each twin sits a half step above the chord it lands on. Either name of a key is fine.",
        answer: { kind: "notes", notes: roots, labels: ["for VI7", "for V7"], anyName: true },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 2) return "";
          if (pc(g.notes[0]) === pc(s.vi)) return `${symbolOf(s.vi, "dom7")} is the plain VI7. Its twin sits a half step above ${symbolOf(s.ii, "m7")}: ${noteName(roots[0])}.`;
          if (pc(g.notes[1]) === pc(s.V)) return `${symbolOf(s.V, "dom7")} is the plain V7. Its twin sits a half step above ${noteName(key)}: ${noteName(roots[1])}.`;
          return `A half step above where each lands: ${noteName(roots[0])} into ${noteName(s.ii)}, ${noteName(roots[1])} into ${noteName(key)}.`;
        },
        label: `Turnaround with twins in ${noteName(key)}`,
        answerText: cs.map(nameOf).join(" "),
        sound: cs.flatMap(voiced),
      };
    }
    case "dress": {
      // Skill 3: the turnaround with dominants, then with the twins.
      const key = sp(a);
      const shape: Shape = b === "twin" ? "twins" : "ragtime";
      const cs = shapeChords(shape, key, true);
      const other = shapeChords(shape === "twins" ? "ragtime" : "twins", key, true);
      const s = steps(key);
      return {
        ...seqItem(
          `${noteName(key)} dressed ${shape === "twins" ? "with the twins" : "with dominants"}: the four chords, in order.`,
          cs,
          [...other, { root: s.vi, k: "m7" }, { root: s.ii, k: "dom7" }],
          ["I", "", "", ""],
        ),
        why: () => SHAPE_WHY[shape],
        label: `${noteName(key)} with ${shape === "twins" ? "the twins" : "dominants"}`,
      };
    }
    case "shape":
    case "hearshape": {
      // Exercise 4 (read), skill 4 (heard): which turnaround.
      const shape = a as Shape;
      const key = sp(b ?? "C");
      const cs = shapeChords(shape, key, shape === "twins" || shape === "1645");
      const heard = kind === "hearshape";
      return {
        prompt: heard ? "A turnaround. Which shape?" : `${cs.map(nameOf).join("  ")}: which turnaround?`,
        help: heard ? "Listen to the bass first, then the chord colors." : undefined,
        show: heard ? { play: { chords: cs.map(voiced), stagger: 1.1 } } : undefined,
        answer: { kind: "choice", options: SHAPE_OPTIONS, right: [SHAPE_NAME[shape]], cols: 2 },
        why: () => `${cs.map(nameOf).join(", ")}. ${SHAPE_WHY[shape]}`,
        label: heard ? `Hear the shape (${SHAPE_NAME[shape]})` : `Name it: ${cs.map(nameOf).join(" ")}`,
        sound: heard ? undefined : cs.flatMap(voiced),
      };
    }
    case "intro": {
      // Skill 5, page 3: the turnaround twice, then the tune.
      const key = sp(a);
      const cs = shapeChords("standard", key);
      const options = cs.map(nameOf);
      return {
        prompt: `The intro in ${noteName(key)}: ${options.join(", ")}, twice. Which chord hands the tune its first bar?`,
        help: "Played in the lesson, counted in; here you name the hand-off.",
        answer: { kind: "choice", options, right: [nameOf(cs[3])], cols: 2 },
        why: () => `The last chord, ${nameOf(cs[3])}, leans into ${noteName(key)}: the tune starts on home.`,
        label: `The intro in ${noteName(key)}`,
        sound: [...cs, ...cs].flatMap(voiced),
      };
    }
    case "land9": {
      // Skill 6, page 3: the chord the tag ending lands on.
      const key = sp(a);
      const six = b === "69";
      const ns = six ? [key, spellAbove(key, 2, 4), spellAbove(key, 4, 7), spellAbove(key, 5, 9), spellAbove(key, 1, 2)] : [...seventh(key, "maj7"), spellAbove(key, 1, 2)];
      const name = six ? `${noteName(key)}6/9` : `${noteName(key)}maj9`;
      return {
        prompt: `The tag ending lands on ${name}. Its five notes, bottom to top?`,
        help: six ? "The triad, then the 6th and the 9th." : "The major 7th chord, then the 9th on top.",
        answer: { kind: "notes", notes: ns, cols: 5 },
        why: () => (six ? `${noteName(key)} ${noteName(ns[1])} ${noteName(ns[2])}, the 6th ${noteName(ns[3])} and the 9th ${noteName(ns[4])}.` : `${symbolOf(key, "maj7")} is ${said(seventh(key, "maj7"))}; the 9th is ${noteName(ns[4])}.`),
        label: `Landing on ${name}`,
        sound: stackUp(ns, 48),
      };
    }
    case "bridge": {
      // Skill 7, page 3: the rhythm changes bridge, III7 VI7 II7 V7.
      const key = sp(a);
      const s = steps(key);
      const right: Chord[] = [s.iii, s.vi, s.ii, s.V].map((root) => ({ root, k: "dom7" as const }));
      const decoys: Chord[] = [{ root: s.I, k: "dom7" }, { root: s.IV, k: "dom7" }, { root: s.vi, k: "m7" }];
      return {
        ...seqItem(`Rhythm changes in ${noteName(key)}: the bridge, four dominants, two bars each.`, right, decoys, ["III7", "VI7", "II7", "V7"], "They fall by 5ths back to the A."),
        why: () => `Steps 3, 6, 2 and 5 of ${noteName(key)}, each a dominant, falling by 5ths: ${right.map(nameOf).join(", ")}.`,
        label: `Rhythm changes bridge in ${noteName(key)}`,
      };
    }
    case "dameron": {
      // X2: four major sevenths.
      const key = sp(a);
      const cs = shapeChords("dameron", key);
      const decoys: Chord[] = [{ root: steps(key).V, k: "maj7" }, { root: steps(key).vi, k: "maj7" }, { root: spellAbove(key, 1, 2), k: "maj7" }];
      return {
        ...seqItem(`The Tadd Dameron turnaround in ${noteName(key)}.`, cs, decoys, ["I", "♭III", "♭VI", "♭II"], "Up a minor 3rd, then up a 4th twice; the last one sits a half step above home."),
        why: (g) =>
          g.kind === "seq" && g.values[3] === nameOf(decoys[0])
            ? `The last chord sits a half step above home: ${nameOf(cs[3])}, sliding down into ${noteName(key)}.`
            : `${cs.map(nameOf).join(", ")}: the roots ${said(cs.map((c) => c.root))}.`,
        label: `Dameron in ${noteName(key)}`,
      };
    }
    case "blues": {
      // X3: bars 11 and 12 of the blues.
      const key = sp(a);
      const s = steps(key);
      const twin = b === "twin";
      const right: Chord[] = [
        { root: key, k: "dom7" },
        { root: twin ? twinOf(s.vi) : s.vi, k: "dom7" },
        { root: s.ii, k: "m7" },
        { root: twin ? twinOf(s.V) : s.V, k: "dom7" },
      ];
      const decoys: Chord[] = [{ root: twin ? s.vi : twinOf(s.vi), k: "dom7" }, { root: twin ? s.V : twinOf(s.V), k: "dom7" }, { root: s.IV, k: "dom7" }];
      return {
        ...seqItem(`The blues in ${noteName(key)}, bars 11 and 12${twin ? ", with the twins" : ""}: four chords, two beats each.`, right, decoys, ["bar 11", "", "bar 12", ""]),
        why: () => (twin ? `${nameOf(right[1])} and ${nameOf(right[3])} are the twins of ${symbolOf(s.vi, "dom7")} and ${symbolOf(s.V, "dom7")}; the ii stays.` : `I vi ii V with the blues' own ${nameOf(right[0])} and a dominant vi: ${right.map(nameOf).join(", ")}.`),
        label: `Blues bars 11 and 12 in ${noteName(key)}${twin ? ", twins" : ""}`,
      };
    }
    case "bent": {
      // X4: the bent notes on the A7 and the G7.
      const key = sp(a);
      const s = steps(key);
      const b9 = spellAbove(s.vi, 1, 1);
      const s9 = spellAbove(s.V, 1, 3);
      const vi3 = seventh(s.vi, "dom7")[1];
      return {
        prompt: `${noteName(key)}, ${symbolOf(s.vi, "dom7")}♭9, ${symbolOf(s.ii, "dom7")}, ${symbolOf(s.V, "dom7")}♯9: the bent note on top of each.`,
        help: "Either name of a key is fine.",
        answer: { kind: "notes", notes: [b9, s9], labels: [`${symbolOf(s.vi, "dom7")}♭9`, `${symbolOf(s.V, "dom7")}♯9`], anyName: true },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length === 2 && pc(g.notes[0]) === (pc(vi3) + 11) % 12) return `${symbolOf(s.vi, "dom7")} keeps its 3rd, ${noteName(vi3)}; only the 9th bends.`;
          return `The flat 9 of ${symbolOf(s.vi, "dom7")} is ${noteName(b9)}, a half step above its root. The sharp 9 of ${symbolOf(s.V, "dom7")} is ${noteName(s9)}, played on the ${noteName(plainOf(s9))} key.`;
        },
        label: `Bent turnaround in ${noteName(key)}`,
        answerText: `${noteName(b9)} on ${symbolOf(s.vi, "dom7")}, ${noteName(s9)} (the ${noteName(plainOf(s9))} key) on ${symbolOf(s.V, "dom7")}`,
        sound: [stackUp([s.vi], 40)[0], ...stackUp([vi3, seventh(s.vi, "dom7")[3], b9], 59)],
      };
    }
  }
  throw new Error(`T20: unknown item ${id}`);
}

const CIRCLE = ["C", "F", "B♭", "E♭", "A♭", "D♭", "G♭", "B", "E", "A", "D", "G"];

export const T20: Chapter = {
  id: "t20",
  code: "T20",
  title: "Turnarounds, Intros and Endings",
  pages: "book pages 196 to 202",
  steps: [
    {
      name: "The pages: the shells, five turnarounds, intros and endings",
      blurb: "Page 1's shells, page 2's five shapes in C, then the intro, the landing chord and the rhythm changes bridge.",
      sheet: ["shells:C", ...["standard", "ragtime", "iii", "twins", "dameron"].map((x) => `shape:${x}:C`), "intro:C", "land9:C:69", "bridge:C"],
      pool: [...CIRCLE.map((k) => `shells:${k}`), ...SHAPES.flatMap((x) => ["F", "G", "B♭"].map((k) => `shape:${x}:${k}`)), ...["C", "F", "G", "B♭"].map((k) => `intro:${k}`), ...["C", "F", "G"].flatMap((k) => [`land9:${k}:69`, `land9:${k}:maj9`]), ...CIRCLE.map((k) => `bridge:${k}`)],
      perRound: 8,
    },
    {
      name: "1 The standard turnaround",
      blurb: "F, G, B♭, E♭ and D: I vi ii V7 with sevenths, then the bass.",
      sheet: ["F", "G", "B♭", "E♭", "D"].flatMap((k) => [`say:${k}`, `bass:${k}`]),
      pool: CIRCLE.flatMap((k) => [`say:${k}`, `bass:${k}`]),
      perRound: 6,
    },
    {
      name: "2 All dominants",
      blurb: "C, F and G: the ragtime turnaround.",
      sheet: ["C", "F", "G"].map((k) => `rag:${k}`),
      pool: CIRCLE.map((k) => `rag:${k}`),
      perRound: 5,
    },
    {
      name: "3 With the twins",
      blurb: "F, B♭ and G: the VI7 and V7 swapped for their tritone twins.",
      sheet: ["F", "B♭", "G"].map((k) => `twins:${k}`),
      pool: CIRCLE.map((k) => `twins:${k}`),
      perRound: 5,
    },
    {
      name: "4 Name the shape",
      blurb: "Six turnarounds in C: which shape each is.",
      sheet: ["ragtime", "iii", "twins", "dameron", "standard", "1645"].map((x) => `shape:${x}:C`),
      pool: SHAPES.flatMap((x) => ["C", "F", "G", "B♭", "D"].map((k) => `shape:${x}:${k}`)),
      perRound: 6,
    },
    {
      name: "5 At the piano",
      blurb: "Written here, played in the lesson: shells in C, F and G, C dressed two ways, the intro, the ending and the rhythm changes.",
      sheet: ["shells:C", "shells:F", "shells:G", "dress:C:rag", "dress:C:twin", "intro:C", "land9:C:maj9", "say:B♭:rc", "bridge:B♭"],
      pool: [...CIRCLE.map((k) => `shells:${k}`), ...CIRCLE.flatMap((k) => [`dress:${k}:rag`, `dress:${k}:twin`]), ...["C", "F", "G"].map((k) => `intro:${k}`), ...CIRCLE.map((k) => `bridge:${k}`)],
      perRound: 8,
    },
    {
      name: "X1 Round the circle",
      blurb: "Extra credit: the standard turnaround in all twelve keys, in circle order.",
      sheet: CIRCLE.map((k) => `say:${k}`),
      perRound: 8,
    },
    {
      name: "X2 The Tadd Dameron turnaround",
      blurb: "Extra credit: four major sevenths in F and in G.",
      sheet: ["F", "G"].map((k) => `dameron:${k}`),
      pool: CIRCLE.map((k) => `dameron:${k}`),
      perRound: 4,
    },
    {
      name: "X3 The blues with a jazz turnaround",
      blurb: "Extra credit: bars 11 and 12 with I vi ii V, then with the twins.",
      sheet: ["blues:C:std", "blues:C:twin"],
      pool: ["C", "F", "G", "B♭"].flatMap((k) => [`blues:${k}:std`, `blues:${k}:twin`]),
      perRound: 4,
    },
    {
      name: "X4 Bent dominants in the turnaround",
      blurb: "Extra credit: the flat 9 on the A7 and the sharp 9 on the G7.",
      sheet: ["bent:C"],
      pool: ["C", "F", "G", "B♭", "D"].map((k) => `bent:${k}`),
      perRound: 3,
    },
  ],
  skills: {
    A: [
      ...["F", "G", "B♭", "D"].map((k) => `say:${k}`),
      ...["C", "F", "G"].map((k) => `shells:${k}`),
      "dress:C:rag",
      "dress:C:twin",
      ...["standard", "ragtime", "twins", "dameron"].map((x) => `hearshape:${x}:C`),
      "intro:C",
      "land9:C:maj9",
      "bridge:B♭",
    ],
    B: [
      ...["E♭", "A", "E", "A♭"].map((k) => `say:${k}`),
      ...["G", "C", "F"].map((k) => `shells:${k}`),
      "dress:F:rag",
      "dress:F:twin",
      ...["iii", "1645", "ragtime", "standard"].map((x) => `hearshape:${x}:C`),
      "intro:F",
      "land9:C:69",
      "say:F:rc",
      "bridge:F",
    ],
  },
  atLesson:
    "Skills 2 and 3 are played in time, two beats a chord; here you write the shells and the chords. Skill 4 is heard here as in the lesson. Skills 5, 6 and 7 are played: the intro counted in and into a tune, the tag ending three times, the rhythm changes A section and bridge; here you name the hand-off, the landing chord and the bridge. Exercise 5 and Extra Credit X1, X3 and X4 are played in the lesson.",
  item,
};
