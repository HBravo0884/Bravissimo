import { mod12, noteName, pc, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { MINOR_SEMIS, scaleFrom, sp, stackUp } from "./common";
import { seventh, symbolOf } from "./t08";
import { ALTERED, PLAIN, plainOf, SCALE_PAIRS } from "./t18";

/** Altered Dominants (T19), book pages 189 to 195. Answers: Skills Check Key pages 47 and 48. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const d7 = (root: Spelled) => symbolOf(root, "dom7");
const dom = (root: Spelled) => seventh(root, "dom7");
const hasDouble = (n: Spelled) => Math.abs(n.acc) > 1;
/** A bent note by the letters, or by its plain name where the letters need a double sharp or flat. */
const tidy = (n: Spelled) => (hasDouble(n) ? plainOf(n) : n);

type Bend = "b9" | "s9" | "b13" | "s11" | "s5";
const BEND_NAME: Record<Bend, string> = { b9: "flat 9", s9: "sharp 9", b13: "flat 13", s11: "sharp 11", s5: "sharp 5" };
const BEND_SIGN: Record<Bend, string> = { b9: "♭9", s9: "♯9", b13: "♭13", s11: "♯11", s5: "♯5" };
/** The bent note, by the letters: flat 9 on the 2nd letter, sharp 9 on the 2nd, flat 13 on the 6th, sharp 11 on the 4th, sharp 5 on the 5th. */
function bent(root: Spelled, b: Bend): Spelled {
  switch (b) {
    case "b9":
      return spellAbove(root, 1, 1);
    case "s9":
      return spellAbove(root, 1, 3);
    case "b13":
      return spellAbove(root, 5, 8);
    case "s11":
      return spellAbove(root, 3, 6);
    case "s5":
      return spellAbove(root, 4, 8);
  }
}
/** The sharp 9 by its plain name, as exercise 1 asks: E♭ on C7, G on E7. */
const s9Plain = (root: Spelled) => plainOf(bent(root, "s9"));
/** The melodic minor a half step above the root. */
const parentOf = (root: Spelled) => sp(PLAIN[mod12(pc(root) + 1)]);
/**
 * The altered scale as the key writes it: the parent melodic minor, by its own
 * letters, played from the dominant's root (B♭7alt: B♭ B C♯ D E F♯ G♯ B♭).
 */
function altScale(root: Spelled): Spelled[] {
  const mm = scaleFrom(parentOf(root), MINOR_SEMIS.mel);
  return [root, ...mm.slice(0, 6), root];
}
const lettersAlt = (root: Spelled) => [...scaleFrom(root, ALTERED), root];

/** The dominant low, the right hand's 3rd, 7th and a top note. */
const handOver = (root: Spelled, top: Spelled) => {
  const ns = dom(root);
  return [stackUp([root], 40)[0], ...stackUp([ns[1], ns[3], top], 59)];
};

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "table": {
      // Page 1's table: the four bent notes of a dominant.
      const root = sp(a);
      const ns = [bent(root, "b9"), s9Plain(root), bent(root, "b13"), bent(root, "s11")].map(tidy);
      return {
        prompt: `${d7(root)}: its flat 9, sharp 9, flat 13 and sharp 11.`,
        help: "Each one a half step from a note of the plain chord. Either name of a key is fine.",
        answer: { kind: "notes", notes: ns, labels: ["♭9", "♯9", "♭13", "♯11"], anyName: true },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 4) return "";
          const plain = [spellAbove(root, 1, 2), spellAbove(root, 1, 2), spellAbove(root, 5, 9), spellAbove(root, 3, 5)];
          const k = ns.findIndex((n, i) => pc(n) !== pc(g.notes[i]));
          if (k < 0) return "";
          const step = k === 0 || k === 2 ? "down" : "up";
          return `${["The 9th", "The 9th", "The 13th", "The 11th"][k]} of ${d7(root)} is ${noteName(plain[k])}; bend it a half step ${step}: ${noteName(ns[k])}.`;
        },
        label: `The bends on ${d7(root)}`,
        answerText: said(ns),
        sound: handOver(root, ns[0]),
      };
    }
    case "row": {
      // Exercise 1: 3rd and 7th, the three bends, and the minor chord it lands on.
      const root = sp(a);
      const ns = dom(root);
      const bends = [bent(root, "b9"), s9Plain(root), bent(root, "b13")].map(tidy);
      const land = spellAbove(root, 3, 5);
      return {
        prompt: `${d7(root)}: the 3rd and 7th, the flat 9, sharp 9 and flat 13, then the root of the minor chord it lands on.`,
        help: "The sharp 9 by its plain name. Either name of a key is fine.",
        answer: { kind: "notes", notes: [ns[1], ns[3], ...bends, land], labels: ["3rd", "7th", "♭9", "♯9", "♭13", "lands on m7"], anyName: true, cols: 2 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 6) return "";
          if (pc(g.notes[0]) === pc(bends[1])) return `A dominant keeps its major 3rd, ${noteName(ns[1])}. ${noteName(bends[1])} bends the 9th, not the 3rd.`;
          if (pc(g.notes[0]) !== pc(ns[1]) || pc(g.notes[1]) !== pc(ns[3])) return `${d7(root)} is ${said(ns)}: the 3rd is ${noteName(ns[1])}, the 7th ${noteName(ns[3])}.`;
          if (pc(g.notes[5]) !== pc(land)) return `${d7(root)} falls a 5th: it lands on ${symbolOf(land, "m7")}.`;
          return `On ${noteName(root)}: the 9th is ${noteName(spellAbove(root, 1, 2))}, down a half step ${noteName(bends[0])}, up a half step ${noteName(bends[1])}; the 13th ${noteName(spellAbove(root, 5, 9))} comes down to ${noteName(bends[2])}.`;
        },
        label: `The bent notes of ${d7(root)}`,
        answerText: `${said([ns[1], ns[3]])}; ${bends.map(noteName).join(", ")}; lands on ${symbolOf(land, "m7")}`,
        sound: [...handOver(root, bends[0]), ...stackUp(seventh(land, "m7"), 48)],
      };
    }
    case "bends": {
      // Skill 1: say the flat 9, sharp 9 and flat 13.
      const root = sp(a);
      const bends = [bent(root, "b9"), s9Plain(root), bent(root, "b13")].map(tidy);
      return {
        prompt: `${d7(root)}: its flat 9, sharp 9 and flat 13.`,
        help: "Either name of a key is fine.",
        answer: { kind: "notes", notes: bends, labels: ["♭9", "♯9", "♭13"], anyName: true },
        why: () => `The 9th of ${d7(root)} is ${noteName(spellAbove(root, 1, 2))}: a half step down, a half step up. The 13th is ${noteName(spellAbove(root, 5, 9))}: a half step down.`,
        label: `The bends on ${d7(root)}`,
        answerText: said(bends),
        sound: handOver(root, bends[0]),
      };
    }
    case "parent": {
      // Exercise 2, skill 4, page 2's table: the melodic minor that gives the altered scale.
      const root = sp(a);
      const p = parentOf(root);
      return {
        prompt: `${d7(root)}alt: the melodic minor it comes from?`,
        help: "Write its root. Either name of the key is fine.",
        answer: { kind: "notes", notes: [p], labels: ["mel. minor"], anyName: true },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 1) return "";
          if (pc(g.notes[0]) === mod12(pc(root) - 1)) return `That is a half step below ${noteName(root)}. Go a half step up: ${noteName(p)}.`;
          return `A half step above ${noteName(root)}: ${noteName(p)} melodic minor.`;
        },
        label: `The parent of ${d7(root)}alt`,
        answerText: `${noteName(p)} melodic minor`,
        sound: stackUp(scaleFrom(p, MINOR_SEMIS.mel), 55),
      };
    }
    case "read": {
      // Exercise 3: root, 3rd, 7th and the bent note from a symbol.
      const root = sp(a);
      const bnd = b as Bend;
      const ns = dom(root);
      const bn = bent(root, bnd);
      const notes = bnd === "s5" ? [root, ns[1], bn, ns[3]] : [root, ns[1], ns[3], bn];
      const sym = `${d7(root)}${BEND_SIGN[bnd]}`;
      return {
        prompt: `${sym}: root, 3rd, 7th and the bent note.`,
        help: "Leave the 5th out. Either name of a key is fine.",
        answer: { kind: "notes", notes, anyName: true, anyOrder: true },
        why: (g) => {
          if (g.kind !== "notes") return "";
          if (g.notes.some((n) => pc(n) === pc(ns[2])) && bnd !== "s5") return `Four notes only: the plain 5th, ${noteName(ns[2])}, stays out. Root, 3rd, 7th, then the bend.`;
          return `${d7(root)} is ${said(ns)}; the ${BEND_NAME[bnd]} is ${noteName(bn)}.`;
        },
        label: sym,
        answerText: said(notes),
        sound: [stackUp([root], 43)[0], ...stackUp(notes.slice(1), 55)],
      };
    }
    case "minor": {
      // Exercise 4, skill 7: the minor ii V i with the flat 9, by its roots.
      const key = sp(a);
      const ii = spellAbove(key, 1, 2);
      const v = spellAbove(key, 4, 7);
      const syms = [`${noteName(ii)}ø`, `${d7(v)}♭9`, symbolOf(key, "m7")];
      return {
        prompt: `${noteName(key)} minor: the roots of ?ø, ?7♭9, ?m7.`,
        help: "Steps 2, 5 and 1 of the minor key.",
        answer: { kind: "notes", notes: [ii, v, key], labels: ["ø", "7♭9", "m7"] },
        why: () => `Steps 2, 5 and 1 of ${noteName(key)} minor: ${syms.join(", ")}. The flat 9 on ${d7(v)} is ${noteName(bent(v, "b9"))}, the key's own flat 6.`,
        label: `Minor ii V i in ${noteName(key)}`,
        answerText: syms.join(", "),
        sound: [
          ...[stackUp([ii], 40)[0], ...stackUp(seventh(ii, "hdim"), 55)],
          ...handOver(v, bent(v, "b9")),
          ...[stackUp([key], 40)[0], ...stackUp(seventh(key, "m7"), 55)],
        ],
      };
    }
    case "voice": {
      // Skill 2, page 3, X2: the right hand, 3rd, 7th and the bent note on top.
      const root = sp(a);
      const bnd = b as Bend;
      const ns = dom(root);
      const top = tidy(bnd === "s9" ? s9Plain(root) : bent(root, bnd));
      const hand = [ns[1], ns[3], top];
      return {
        prompt: `${d7(root)}${BEND_SIGN[bnd]}: the right hand, the 3rd, the 7th and the bent note on top.`,
        help: "Left hand the root. Either name of a key is fine.",
        answer: { kind: "notes", notes: hand, labels: ["3rd", "7th", BEND_SIGN[bnd]], anyName: true },
        why: () => `${d7(root)}'s 3rd and 7th are ${noteName(ns[1])} and ${noteName(ns[3])}; the ${BEND_NAME[bnd]} on top is ${noteName(top)}.`,
        label: `${d7(root)}${BEND_SIGN[bnd]} in the hand`,
        answerText: said(hand),
        sound: handOver(root, top),
      };
    }
    case "alt": {
      // Skill 3, page 2, X3: the altered scale, from the root.
      const root = sp(a);
      const ns = altScale(root);
      const p = parentOf(root);
      return {
        prompt: `${d7(root)}alt: the altered scale, up from ${noteName(root)}.`,
        help: "The melodic minor a half step up, played from the root. Either name of a key is fine.",
        answer: { kind: "notes", notes: ns, anyName: true, cols: 4 },
        why: (g) => {
          if (g.kind !== "notes" || !g.notes.length) return "";
          if (pc(g.notes[0]) === pc(p)) return `That starts on ${noteName(p)}. Start on ${noteName(root)}, the dominant's root, and walk the same seven notes.`;
          return `${noteName(p)} melodic minor from ${noteName(root)}: ${said(ns)}. The walk is 1 2 1 2 2 2 2.`;
        },
        label: `${noteName(root)} altered`,
        answerText: said(ns),
        sound: stackUp(ns, 55),
      };
    }
    case "hear": {
      // Skill 5: plain or altered.
      const root = sp(a);
      const bnd = b === "plain" ? null : (b as Bend);
      const top = bnd ? bent(root, bnd) : dom(root)[2];
      return {
        prompt: "A dominant. Plain, or altered?",
        help: "Listen to the top note against the 3rd and 7th.",
        show: { play: { chords: [handOver(root, top)], stagger: 1 } },
        answer: { kind: "choice", options: ["plain", "altered"], right: [bnd ? "altered" : "plain"], cols: 2 },
        why: () => (bnd ? `${d7(root)}${BEND_SIGN[bnd]}: the top note, ${noteName(top)}, is bent.` : `${d7(root)} with its 5th, ${noteName(top)}, on top: nothing bent.`),
        label: `Hear it: ${d7(root)}${bnd ? BEND_SIGN[bnd] : ""}`,
        answerText: bnd ? "altered" : "plain",
      };
    }
    case "nine": {
      // Skill 6: a root and a 9th above, flat, plain or sharp.
      const root = sp(a);
      const semis = { b9: 13, "9": 14, s9: 15 }[b] ?? 14;
      const name = { b9: "flat 9", "9": "9", s9: "sharp 9" }[b] ?? "9";
      const low = stackUp([root], 48)[0];
      return {
        prompt: "A root and a 9th above. Flat 9, 9 or sharp 9?",
        help: "The flat 9 rubs hardest; the sharp 9 sounds like a minor 3rd an octave up.",
        show: { play: { chords: [[low], [low + semis], [low, low + semis]], stagger: 0.8 } },
        answer: { kind: "choice", options: ["flat 9", "9", "sharp 9"], right: [name], cols: 3 },
        why: () => `An octave and ${semis - 12} half step${semis - 12 > 1 ? "s" : ""}: the ${name}.`,
        label: `Hear the 9th: ${name} on ${noteName(root)}`,
        answerText: name,
      };
    }
    case "side": {
      // X1: the same seven notes over two basses.
      const g = sp(a);
      const bass = sp(b);
      const isAlt = pc(bass) === pc(g);
      const ns = lettersAlt(g).slice(0, 7).map(tidy);
      const right = isAlt ? "altered: dark, leaning" : "Lydian dominant: bright";
      return {
        prompt: `${noteName(g)} altered's seven notes over a low ${noteName(bass)}. Which sound does the bass give them?`,
        show: { play: { midis: [stackUp([bass], 36)[0], ...stackUp(ns, 55)] } },
        answer: { kind: "choice", options: ["altered: dark, leaning", "Lydian dominant: bright"], right: [right] },
        why: () =>
          isAlt
            ? `Over ${noteName(g)} the ${said(ns.filter((_, i) => [1, 2, 4, 5].includes(i)))} are bends of the chord.`
            : `Over ${noteName(bass)} the same notes are its 9th, 3rd, sharp 11 and 13: ${noteName(bass)} Lydian dominant.`,
        label: `${noteName(g)} altered over ${noteName(bass)}`,
      };
    }
    case "land": {
      // Page 3's second point and X4: how freely to bend.
      const minor = a === "minor";
      const right = minor ? "bend freely" : "bend less, or for one beat";
      return {
        prompt: `A V7 landing in ${minor ? "minor" : "major"}: how much can you bend it?`,
        answer: { kind: "choice", options: ["bend freely", "bend less, or for one beat"], right: [right] },
        why: () =>
          minor
            ? "In minor the flat 9 and flat 13 are the key's own notes, so the bends fit."
            : "In major the plain 9 and 13 are the key's notes; the bends rub against them.",
        label: `Bending into ${minor ? "minor" : "major"}`,
      };
    }
  }
  throw new Error(`T19: unknown item ${id}`);
}

const DOMS = ["G", "C", "D", "A", "F", "E", "B♭", "E♭", "A♭", "D♭", "F♯", "B"];
const MINOR_KEYS = ["A", "D", "G", "C", "E", "B", "F", "F♯"];

export const T19: Chapter = {
  id: "t19",
  code: "T19",
  title: "Altered Dominants",
  pages: "book pages 189 to 195",
  steps: [
    {
      name: "The pages: the bends, the scale and its parent",
      blurb: "Page 1's table of bent notes on six dominants, then page 2's four altered scales and where they come from.",
      sheet: [...["G", "C", "D", "A", "F", "E"].map((r) => `table:${r}`), ...["G", "C", "D", "A"].map((r) => `parent:${r}`)],
      pool: [...DOMS.map((r) => `table:${r}`), ...DOMS.map((r) => `parent:${r}`)],
      perRound: 8,
    },
    {
      name: "1 The bent notes",
      blurb: "Five dominants: the 3rd and 7th, the three bends, and where each lands.",
      sheet: ["C", "D", "A", "F", "E"].map((r) => `row:${r}`),
      pool: DOMS.map((r) => `row:${r}`),
      perRound: 5,
    },
    {
      name: "2 The altered scale",
      blurb: "Six dominants: the melodic minor a half step above the root.",
      sheet: ["C", "D", "F", "B♭", "E", "A"].map((r) => `parent:${r}`),
      pool: DOMS.map((r) => `parent:${r}`),
      perRound: 8,
    },
    {
      name: "3 Read the symbol",
      blurb: "Six symbols: root, 3rd, 7th and the bent note.",
      sheet: ["G:b9", "C:s9", "D:b13", "A:s5", "F:b9", "E:s9"].map((x) => `read:${x}`),
      pool: DOMS.flatMap((r) => ["b9", "s9", "b13", "s5"].map((x) => `read:${r}:${x}`)),
      perRound: 8,
    },
    {
      name: "4 The minor ii V i with the flat 9",
      blurb: "A, D, G and C minor: the three roots.",
      sheet: ["A", "D", "G", "C"].map((k) => `minor:${k}`),
      pool: MINOR_KEYS.map((k) => `minor:${k}`),
      perRound: 6,
    },
    {
      name: "5 At the piano",
      blurb: "Written here, played in the lesson: G7 and D7 with each bend, G altered, then plain or altered and the 9ths by ear.",
      sheet: [
        ...["b9", "s9", "b13"].flatMap((x) => [`voice:G:${x}`, `voice:D:${x}`]),
        "alt:G",
        "hear:G:plain",
        "hear:G:b9",
        "hear:D:b13",
        "nine:G:b9",
        "nine:C:9",
        "nine:D:s9",
      ],
      pool: [
        ...DOMS.flatMap((r) => ["b9", "s9", "b13"].map((x) => `voice:${r}:${x}`)),
        ...["C", "D", "E", "F", "G", "A"].flatMap((r) => ["plain", "b9", "s9", "b13"].map((x) => `hear:${r}:${x}`)),
        ...["C", "D", "E", "F", "G", "A"].flatMap((r) => ["b9", "9", "s9"].map((x) => `nine:${r}:${x}`)),
      ],
      perRound: 8,
    },
    {
      name: "X1 The same scale from both sides",
      blurb: "Extra credit: G altered over G, then over D flat.",
      sheet: ["side:G:G", "side:G:D♭"],
      pool: SCALE_PAIRS.flatMap(([l, g]) => [`side:${g}:${g}`, `side:${g}:${l}`]),
      perRound: 4,
    },
    {
      name: "X2 The Hendrix loop",
      blurb: "Extra credit: E7♯9, D7♯9 and C7♯9 in the right hand.",
      sheet: ["E", "D", "C"].map((r) => `voice:${r}:s9`),
    },
    {
      name: "X3 Round the circle",
      blurb: "Extra credit: the altered scale on six dominants.",
      sheet: ["C", "F", "B♭", "E♭", "A♭", "D♭"].map((r) => `alt:${r}`),
      pool: DOMS.map((r) => `alt:${r}`),
      perRound: 6,
    },
    {
      name: "X4 A bend that lands in major",
      blurb: "Extra credit: how freely to bend, landing in major or in minor.",
      sheet: ["land:major", "land:minor"],
    },
  ],
  skills: {
    A: [
      ...["C", "D", "A", "F"].map((r) => `bends:${r}`),
      ...["G:b9", "G:s9", "G:b13", "D:b9"].map((x) => `voice:${x}`),
      "alt:G",
      "alt:D",
      ...["C", "F", "B♭", "A"].map((r) => `parent:${r}`),
      ...["G:plain", "G:b9", "G:plain:2", "G:s9", "G:b13", "G:plain:3"].map((x) => `hear:${x}`),
      ...["b9", "9", "s9", "9:2", "b9:2", "s9:2"].map((x) => `nine:G:${x}`),
      ...["A", "D", "G"].map((k) => `minor:${k}`),
    ],
    B: [
      ...["E", "B♭", "E♭", "B"].map((r) => `bends:${r}`),
      ...["C:b9", "C:s9", "C:b13", "A:b9"].map((x) => `voice:${x}`),
      "alt:C",
      "alt:A",
      ...["D", "E", "G", "E♭"].map((r) => `parent:${r}`),
      ...["D:b13", "D:plain", "D:s9", "D:plain:2", "D:b9", "D:b9:2"].map((x) => `hear:${x}`),
      ...["s9", "9", "b9", "b9:2", "9:2", "s9:2"].map((x) => `nine:C:${x}`),
      ...["D", "C", "A"].map((k) => `minor:${k}`),
    ],
  },
  atLesson:
    "Skill 2 is played, each bend into the minor chord; here you write the right hand. Skill 3 is played up and down over the root; here you write the scale. Skills 5 and 6 are heard here as in the lesson. Skill 7 is played in three keys; here you write the roots. Exercise 5 and Extra Credit X1, X2 and X4 are played in the lesson.",
  item,
};
