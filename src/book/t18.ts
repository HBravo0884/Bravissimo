import { mod12, noteName, pc, sameNote, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { scaleFrom, sp, stackUp } from "./common";
import { seventh, symbolOf, type Seventh } from "./t08";

/** Tritone Substitution (T18), book pages 182 to 188. Answers: Skills Check Key pages 45 and 46. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
/** Roots the plain way, as the six pairs print them: D♭7, not C♯7; G♭7; B7, not C♭7. */
export const PLAIN = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
export const plainOf = (n: Spelled) => sp(PLAIN[pc(n)]);
/** The dominant a tritone away: six half steps, the same 3rd and 7th swapped. */
export const twinOf = (root: Spelled) => sp(PLAIN[mod12(pc(root) + 6)]);
const dom = (root: Spelled) => seventh(root, "dom7");
const d7 = (root: Spelled) => symbolOf(root, "dom7");
const guide = (ns: Spelled[]) => [ns[1], ns[3]];

/** A major key's ii, V7 and I, and the sub that takes the V7's place. */
function keyRow(key: Spelled) {
  const ii = spellAbove(key, 1, 2);
  const v = spellAbove(key, 4, 7);
  return { ii, v, sub: twinOf(v), key };
}
export const LYDIAN_DOM = [0, 2, 4, 6, 7, 9, 10];
export const ALTERED = [0, 1, 3, 4, 6, 8, 10];
const withTop = (ns: Spelled[]) => [...ns, ns[0]];

/** A chord over its bass: the bass low, the chord above. */
const voiced = (root: Spelled, s: Seventh) => [stackUp([root], 40)[0], ...stackUp(seventh(root, s), 55)];

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "name": {
      // Skill 1, page 1's six pairs: the twin by name.
      const root = sp(a);
      const twin = twinOf(root);
      const fifthUp = plainOf(spellAbove(root, 4, 7));
      const fifthDown = plainOf(spellAbove(root, 3, 5));
      const half = plainOf(spellAbove(root, 1, 1));
      const options = [d7(twin), d7(fifthUp), d7(fifthDown), d7(half)].sort();
      return {
        prompt: `${d7(root)}: its twin, the dominant a tritone away?`,
        help: "Same 3rd and 7th, swapped round.",
        answer: { kind: "choice", options, right: [d7(twin)], cols: 2 },
        why: (g) => {
          if (g.kind !== "choice") return "";
          if (g.value === d7(fifthUp) || g.value === d7(fifthDown)) return `${g.value} is a 5th from ${noteName(root)}. Go a tritone instead, halfway round the octave: ${noteName(twin)}.`;
          if (g.value === d7(half)) return `${g.value} is a half step up. The twin is six half steps from ${noteName(root)}.`;
          return "";
        },
        label: `The twin of ${d7(root)}`,
        sound: [...stackUp(dom(root), 55), ...stackUp(dom(twin), 55)],
      };
    }
    case "twin": {
      // Exercise 1: the 3rd and 7th, then the twin and its four notes.
      const root = sp(a);
      const ns = dom(root);
      const twin = twinOf(root);
      const tn = dom(twin);
      return {
        prompt: `${d7(root)}: its 3rd and 7th, then its twin's four notes.`,
        help: "Spell the twin by the letters, every other letter (C♭ is the key called B).",
        answer: { kind: "notes", notes: [...guide(ns), ...tn], labels: ["3rd", "7th", "Twin", "its 3rd", "its 5th", "its 7th"], cols: 2 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 6) return "";
          if (!sameNote(g.notes[0], ns[1]) || !sameNote(g.notes[1], ns[3])) return `${d7(root)} is ${said(ns)}: the 3rd is ${noteName(ns[1])}, the 7th ${noteName(ns[3])}.`;
          const r = g.notes[2];
          if (pc(r) === mod12(pc(root) + 7) || pc(r) === mod12(pc(root) + 5)) return `${noteName(r)} is a 5th from ${noteName(root)}. Count six half steps instead, halfway round the octave: ${noteName(twin)}.`;
          if (pc(r) !== pc(twin)) return `The twin sits six half steps from ${noteName(root)}: ${noteName(twin)}.`;
          if (g.notes.slice(2).every((n, i) => pc(n) === pc(tn[i]))) return `Right keys. By the letters, every other letter: ${said(tn)}.`;
          return `${d7(twin)} is a dominant 7 on ${noteName(twin)}: ${said(tn)}.`;
        },
        label: `The twin of ${d7(root)}`,
        answerText: `${said(guide(ns))}; twin ${d7(twin)}, ${said(tn)}`,
        sound: [...stackUp(dom(root), 55), ...stackUp(tn, 55)],
      };
    }
    case "sub": {
      // Exercise 2: the sub in place of the V7, a half step above the I.
      const { ii, v, sub, key } = keyRow(sp(a));
      return {
        prompt: `${noteName(key)} major: ${symbolOf(ii, "m7")}, ?7, ${symbolOf(key, "maj7")}. The root of the sub in place of ${d7(v)}?`,
        help: "Either name of the key is fine.",
        answer: { kind: "notes", notes: [sub], labels: ["sub"], anyName: true },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 1) return "";
          const n = g.notes[0];
          if (pc(n) === pc(v)) return `${d7(v)} is the plain V7. Its twin takes its place: a half step above ${noteName(key)}.`;
          if (pc(n) === mod12(pc(ii) + 1)) return `That sits just over the ii, ${noteName(ii)}. The sub sits just over where it lands, ${noteName(key)}.`;
          return `The sub sits a half step above the I: ${noteName(sub)} over ${noteName(key)}.`;
        },
        label: `The sub in ${noteName(key)} major`,
        answerText: d7(sub),
        sound: [...voiced(ii, "m7"), ...voiced(sub, "dom7"), ...voiced(key, "maj7")],
      };
    }
    case "subrow": {
      // X2: ii, sub, I round the circle in the flat keys.
      const { ii, v, sub, key } = keyRow(sp(a));
      const right = [symbolOf(ii, "m7"), d7(sub), symbolOf(key, "maj7")];
      const tokens = [...right, d7(v), d7(plainOf(spellAbove(ii, 1, 1))), symbolOf(key, "dom7")].sort();
      return {
        prompt: `${noteName(key)} major: ii, the sub, I, in order.`,
        help: "The bass slides by half steps.",
        answer: { kind: "seq", tokens: [...new Set(tokens)], right, labels: ["ii", "sub", "I"] },
        why: (g) => (g.kind === "seq" && g.values[1] === d7(v) ? `${d7(v)} is the plain V7. The sub is its twin, ${d7(sub)}, a half step above ${noteName(key)}.` : `The bass walks ${noteName(ii)}, ${noteName(sub)}, ${noteName(key)}.`),
        label: `ii, sub, I in ${noteName(key)}`,
        answerText: right.join(" "),
        sound: [...voiced(ii, "m7"), ...voiced(sub, "dom7"), ...voiced(key, "maj7")],
      };
    }
    case "share": {
      // Exercise 3, skill 3: the two keys a pair shares.
      const root = sp(a);
      const twin = twinOf(root);
      const g2 = guide(dom(root));
      return {
        prompt: `${d7(root)} and ${d7(twin)}: the two keys they share?`,
        help: "By the plainest name, either order.",
        answer: { kind: "notes", notes: g2, anyName: true, anyOrder: true },
        why: (g) => {
          if (g.kind !== "notes") return "";
          if (g.notes.some((n) => pc(n) === pc(root) || pc(n) === pc(twin))) return `${noteName(root)} and ${noteName(twin)} are the roots, and the roots differ. Look for each chord's 3rd and 7th.`;
          return `${d7(root)} is ${said(dom(root))}; ${d7(twin)} is ${said(dom(twin))}. Find the two keys in both.`;
        },
        label: `${d7(root)} and ${d7(twin)} share`,
        answerText: `${noteName(g2[0])} and ${noteName(g2[1])}`,
        sound: stackUp(g2, 60),
      };
    }
    case "bass": {
      // Exercise 4, skill 6, X3: the bass of ii, sub, I.
      const { ii, v, sub, key } = keyRow(sp(a));
      const right = [ii, sub, key];
      return {
        prompt: `${noteName(key)} major: the three bass notes of ii, sub, I.`,
        help: "Either name of a key is fine.",
        answer: { kind: "notes", notes: right, labels: ["ii", "sub", "I"], anyName: true },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 3) return "";
          if (pc(g.notes[1]) === pc(v)) return `${noteName(ii)}, ${noteName(v)}, ${noteName(key)} is the bass without the sub, falling by 5ths. Swap in the sub and the middle note becomes ${noteName(sub)}, just over ${noteName(key)}.`;
          return `The bass walks down by half steps from the ii: ${said(right)}.`;
        },
        label: `The bass in ${noteName(key)} major`,
        answerText: right.map(noteName).join(", "),
        sound: right.map((n) => stackUp([n], 40)[0]),
      };
    }
    case "swap": {
      // Skill 2, page 2: ii, sub, I as shells, the 3rd then the 7th of each.
      const { ii, v, sub, key } = keyRow(sp(a));
      const chords: [Spelled, Seventh][] = [[ii, "m7"], [sub, "dom7"], [key, "maj7"]];
      const shells = chords.map(([r, s]) => guide(seventh(r, s)));
      const syms = chords.map(([r, s]) => symbolOf(r, s));
      return {
        prompt: `${noteName(key)} major with the sub: the shells of ${syms.join(", ")}.`,
        help: "Each row: the 3rd, then the 7th. Either name of a key is fine.",
        answer: { kind: "notes", notes: shells.flat(), labels: syms.flatMap((s) => [s, ""]), anyName: true, cols: 2 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 6) return "";
          const k = shells.findIndex((sh, i) => sh.some((n, j) => pc(n) !== pc(g.notes[i * 2 + j])));
          if (k < 0) return "";
          const vg = guide(dom(v));
          if (k === 1 && pc(g.notes[2]) === pc(vg[0]) && pc(g.notes[3]) === pc(vg[1]))
            return `That is ${d7(v)}'s shell. ${d7(sub)}'s 3rd is ${noteName(shells[1][0])} and its 7th ${noteName(shells[1][1])}: the same two keys, the other way up.`;
          return `${syms[k]} is ${said(seventh(...chords[k]))}: its 3rd, then its 7th.`;
        },
        label: `The swap in ${noteName(key)} major`,
        answerText: syms.map((s, i) => `${s} ${said(shells[i])}`).join("; "),
        sound: chords.flatMap(([r], i) => [stackUp([r], 40)[0], ...stackUp(shells[i], 60)]),
      };
    }
    case "blues": {
      // Skill 4, page 2: the twelve bars with the sub in bar 4.
      const one = sp(a);
      const four = spellAbove(one, 3, 5);
      const twin = twinOf(one);
      const right = d7(twin);
      const options = [right, d7(one), d7(spellAbove(one, 4, 7)), d7(twinOf(four))].sort();
      return {
        prompt: `The twelve bars in ${noteName(one)}. Bar 4's ${d7(one)} leans into the ${d7(four)} of bar 5. Its sub?`,
        help: "Played in the lesson, in time; here you name it.",
        answer: { kind: "choice", options, right: [right], cols: 2 },
        why: () => `The sub sits a half step above where it lands, ${noteName(four)}: ${right}${noteName(twin) === "B" ? " (C♭7 by the letters)" : ""}.`,
        label: `The blues in ${noteName(one)}, bar 4`,
        answerText: noteName(twin) === "B" ? `${right} (C♭7 by the letters)` : right,
        sound: [...voiced(twin, "dom7"), ...voiced(four, "dom7")],
      };
    }
    case "hear": {
      // Skill 5: plain or sub, by the bass.
      const { ii, v, sub, key } = keyRow(sp(a));
      const isSub = b === "sub";
      const mid = isSub ? sub : v;
      return {
        prompt: "A ii V I. Plain, or with the sub?",
        help: "Listen to the bass under the middle chord.",
        show: { play: { chords: [voiced(ii, "m7"), voiced(mid, "dom7"), voiced(key, "maj7")], stagger: 1.2 } },
        answer: { kind: "choice", options: ["plain", "sub"], right: [isSub ? "sub" : "plain"], cols: 2 },
        why: () =>
          isSub
            ? `The bass slid ${noteName(ii)}, ${noteName(sub)}, ${noteName(key)}: half steps, so the middle chord was the sub.`
            : `The bass fell ${noteName(ii)}, ${noteName(v)}, ${noteName(key)}: 5ths, so the middle chord was the plain V7.`,
        label: `Hear it in ${noteName(key)} (${isSub ? "sub" : "plain"})`,
        answerText: isSub ? "sub" : "plain",
      };
    }
    case "int": {
      // Exercise 5's ear drill: 4th, tritone or 5th.
      const root = sp(a);
      const semis = { "4th": 5, tritone: 6, "5th": 7 }[b] ?? 6;
      const low = stackUp([root], 55)[0];
      return {
        prompt: "Two notes. A 4th, a tritone or a 5th?",
        help: "The tritone is the restless one, between the other two.",
        show: { play: { chords: [[low], [low + semis], [low, low + semis]], stagger: 0.8 } },
        answer: { kind: "choice", options: ["4th", "tritone", "5th"], right: [b], cols: 3 },
        why: () => `${b === "4th" ? "Five" : b === "5th" ? "Seven" : "Six"} half steps: a ${b}. The 4th has five, the tritone six, the 5th seven.`,
        label: `Hear it: ${b} on ${noteName(root)}`,
        answerText: b,
      };
    }
    case "why": {
      // Skill 7: why the twin can stand in.
      const root = sp(a);
      const twin = twinOf(root);
      const g2 = guide(dom(root));
      const right = `They share ${noteName(g2[0])} and ${noteName(g2[1])}, the 3rd and 7th, swapped round.`;
      const options = [
        right,
        `Their roots are a 5th apart.`,
        `They share the root and the 5th.`,
        `${d7(twin)} is the V7 of ${noteName(root)}.`,
      ];
      return {
        prompt: `Why can ${d7(twin)} stand in for ${d7(root)}?`,
        help: "Said in the lesson in one sentence; here you pick it.",
        answer: { kind: "choice", options, right: [right] },
        why: () => `The lean lives in the 3rd and 7th. ${d7(root)} and ${d7(twin)} have the same two, so either one leads home.`,
        label: `Why ${d7(twin)} for ${d7(root)}`,
        sound: [...stackUp(dom(root), 55), ...stackUp(dom(twin), 55)],
      };
    }
    case "iitoo": {
      // X1: the whole ii V moved a tritone.
      const ii = sp(a);
      const v = spellAbove(ii, 3, 5);
      const pair = (x: Spelled, y: Spelled) => `${symbolOf(x, "m7")} ${d7(y)}`;
      const right = pair(twinOf(ii), twinOf(v));
      const options = [right, pair(ii, twinOf(v)), pair(plainOf(spellAbove(ii, 4, 7)), plainOf(spellAbove(v, 4, 7))), pair(plainOf(spellAbove(ii, 1, 1)), plainOf(spellAbove(v, 1, 1)))].sort();
      const att = noteName(ii) === "B♭";
      return {
        prompt: `The ii V a tritone away from ${pair(ii, v)}?`,
        help: att ? "All the Things You Are, bar 3, the way Levine plays it." : "Move both chords, not only the V.",
        answer: { kind: "choice", options, right: [right], cols: 2 },
        why: (g) =>
          g.kind === "choice" && g.value === pair(ii, twinOf(v))
            ? `That moves only the V. Here the ii moves too: ${noteName(ii)} to ${noteName(twinOf(ii))}.`
            : `Both roots move six half steps: ${noteName(ii)} to ${noteName(twinOf(ii))}, ${noteName(v)} to ${noteName(twinOf(v))}.`,
        label: `The ii too: ${pair(ii, v)}`,
        sound: [...voiced(twinOf(ii), "m7"), ...voiced(twinOf(v), "dom7")],
      };
    }
    case "other": {
      // X3: the swap runs both ways.
      const key = sp(a);
      const { v, sub } = keyRow(key);
      const right = `the sub of ${d7(v)}`;
      const options = [right, `the V7 of ${noteName(spellAbove(sub, 3, 5))}`, `the ii of ${noteName(key)}`];
      return {
        prompt: `A tune lands on ${noteName(key)}. Its V7 is ${d7(v)}. What is ${d7(sub)} here?`,
        help: `${symbolOf(spellAbove(key, 1, 2), "m7")}, ${d7(sub)}, ${symbolOf(key, "maj7")}.`,
        answer: { kind: "choice", options, right: [right], cols: 3 },
        why: () => `${d7(sub)} lands on ${noteName(key)}, a half step down: it is the twin of ${d7(v)}, standing in.`,
        label: `Both ways: ${d7(sub)} to ${noteName(key)}`,
        sound: [...voiced(sub, "dom7"), ...voiced(key, "maj7")],
      };
    }
    case "lyd":
    case "alt": {
      // X4: one scale, two names.
      const root = sp(a);
      const ns = withTop(scaleFrom(root, kind === "lyd" ? LYDIAN_DOM : ALTERED));
      const name = kind === "lyd" ? `${noteName(root)} Lydian dominant` : `${noteName(root)} altered`;
      return {
        prompt: `${name}, up from ${noteName(root)}.`,
        help: kind === "lyd" ? "A major scale with the 4th raised and the 7th lowered." : `The same seven notes as ${noteName(twinOf(root))} Lydian dominant, from ${noteName(root)}.`,
        answer: { kind: "notes", notes: ns, cols: 4 },
        why: (g) => {
          if (g.kind !== "notes") return "";
          if (kind === "lyd") return `${noteName(root)} major with the 4th raised to ${noteName(ns[3])} and the 7th lowered to ${noteName(ns[6])}: ${said(ns)}.`;
          return `Every letter once from ${noteName(root)}: a half step, a whole step, a half step, then whole steps to the top. ${said(ns)}.`;
        },
        label: name,
        sound: stackUp(ns, 55),
      };
    }
  }
  throw new Error(`T18: unknown item ${id}`);
}

/** Dominants from the six pairs. */
const DOMS = ["G", "D♭", "C", "G♭", "F", "B", "B♭", "E", "E♭", "A", "A♭", "D"];
const KEYS = ["C", "F", "B♭", "E♭", "A♭", "D♭", "G♭", "B", "E", "A", "D", "G"];
/** X4 pairs whose scales spell with single sharps and flats: the sub's root, then the dominant's. */
export const SCALE_PAIRS = [["D♭", "G"], ["G♭", "C"], ["A♭", "D"], ["E♭", "A"], ["B♭", "E"], ["F", "B"]];

export const T18: Chapter = {
  id: "t18",
  code: "T18",
  title: "Tritone Substitution",
  pages: "book pages 182 to 188",
  steps: [
    {
      name: "The pages: the six pairs, the swap, the blues",
      blurb: "Each dominant's twin, the ii V I with the sub as shells, and bar 4 of the blues.",
      sheet: ["G", "C", "F", "B♭", "E♭", "A♭"].map((r) => `name:${r}`).concat(["swap:C", "blues:C"]),
      pool: [...DOMS.map((r) => `name:${r}`), ...KEYS.map((k) => `swap:${k}`), "blues:C", "blues:F", "blues:G", "blues:B♭"],
      perRound: 8,
    },
    {
      name: "1 Find the twin",
      blurb: "The 3rd and 7th, then the dominant a tritone away and its four notes.",
      sheet: ["C", "F", "A", "E♭", "B", "D"].map((r) => `twin:${r}`),
      pool: DOMS.map((r) => `twin:${r}`),
      perRound: 6,
    },
    {
      name: "2 The sub in the ii V I",
      blurb: "Six keys: the root of the sub, a half step above the I.",
      sheet: ["F", "B♭", "G", "E♭", "D", "A"].map((k) => `sub:${k}`),
      pool: KEYS.map((k) => `sub:${k}`),
      perRound: 8,
    },
    {
      name: "3 The two keys they share",
      blurb: "Four pairs: the 3rd and 7th they have in common.",
      sheet: ["G", "C", "F", "B♭"].map((r) => `share:${r}`),
      pool: DOMS.map((r) => `share:${r}`),
      perRound: 6,
    },
    {
      name: "4 The bass line",
      blurb: "Four keys: the bass of ii, sub, I.",
      sheet: ["A", "E", "D", "B♭"].map((k) => `bass:${k}`),
      pool: KEYS.map((k) => `bass:${k}`),
      perRound: 6,
    },
    {
      name: "5 At the piano",
      blurb: "Written here, played in the lesson: the swap in C, F and G, the blues, then 4th, tritone or 5th by ear.",
      sheet: ["swap:C", "swap:F", "swap:G", "blues:C", "int:C:4th", "int:E:tritone", "int:G:5th", "int:D:tritone", "int:A:4th", "int:F:tritone"],
      pool: [...KEYS.map((k) => `swap:${k}`), ...["C", "D", "E", "F", "G", "A", "B♭"].flatMap((r) => ["4th", "tritone", "5th"].map((x) => `int:${r}:${x}`))],
      perRound: 8,
    },
    {
      name: "X1 Substitute the ii as well",
      blurb: "Extra credit: the whole ii V a tritone away, before C and in All the Things You Are.",
      sheet: ["iitoo:D", "iitoo:B♭"],
      pool: KEYS.map((k) => `iitoo:${noteName(spellAbove(sp(k), 1, 2))}`),
      perRound: 4,
    },
    {
      name: "X2 Round the circle with the sub",
      blurb: "Extra credit: ii, sub, I in the six flat keys.",
      sheet: ["F", "B♭", "E♭", "A♭", "D♭", "G♭"].map((k) => `subrow:${k}`),
      pool: KEYS.map((k) => `subrow:${k}`),
      perRound: 6,
    },
    {
      name: "X3 The other way round",
      blurb: "Extra credit: G7 as the sub of D♭7, landing on G flat.",
      sheet: ["other:G♭", "bass:G♭"],
      pool: ["G♭", "B", "E", "A", "D♭", "A♭"].flatMap((k) => [`other:${k}`, `bass:${k}`]),
      perRound: 4,
    },
    {
      name: "X4 The scale under the sub",
      blurb: "Extra credit: D♭ Lydian dominant, then the same seven notes from G.",
      sheet: ["lyd:D♭", "alt:G"],
      pool: SCALE_PAIRS.flatMap(([l, g]) => [`lyd:${l}`, `alt:${g}`]),
      perRound: 4,
    },
  ],
  skills: {
    A: [
      ...["C", "F", "A", "E♭"].map((r) => `name:${r}`),
      ...["C", "F", "G"].map((k) => `swap:${k}`),
      ...["G", "C", "F"].map((r) => `share:${r}`),
      "blues:C",
      ...["C:plain", "C:sub", "F:sub", "F:plain", "G:sub", "G:plain"].map((x) => `hear:${x}`),
      "bass:C",
      "bass:F",
      "why:G",
    ],
    B: [
      ...["D", "B♭", "E", "B"].map((r) => `name:${r}`),
      ...["G", "C", "F"].map((k) => `swap:${k}`),
      ...["B♭", "E♭", "A♭"].map((r) => `share:${r}`),
      "blues:F",
      ...["F:sub", "C:plain", "G:sub", "G:plain", "C:sub", "F:plain"].map((x) => `hear:${x}`),
      "bass:G",
      "bass:B♭",
      "why:C",
    ],
  },
  atLesson:
    "Skills 2 and 4 are played, the swap in shells and the twelve bars in time; here you write the shells and name the sub. Skill 3's shared keys are played; here you write them. Skill 5 is heard here as in the lesson. Skill 6 is sung while playing; here you write the bass. Skill 7 is said in one sentence; here you pick it. Exercise 5 and Extra Credit X1 to X4 are played in the lesson.",
  item,
};
