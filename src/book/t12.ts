import { mod12, noteName, pc, sameNote, spellAbove, triad, type Spelled } from "../music/triads";
import type { BookItem, Chapter, Given } from "./model";
import { sp, stackUp } from "./common";
import { parseSymbol, seventh } from "./t08";

/** Voice Leading (T12), book pages 147 to 153. Answers: Skills Check Key pages 35 and 36. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
const notesOf = (s: string) => s.split("-").map(sp);
const BTM = ["bottom", "middle", "top"];

/** "Am" is A minor, "G7" G7, "Dm7" its shell 3rd and 7th: the notes a hand keeps. */
function tonesOf(sym: string, shell = false): Spelled[] {
  if (/7/.test(sym)) {
    const { root, s } = parseSymbol(sym);
    const n = seventh(root, s);
    return shell ? [n[1], n[3]] : [n[0], n[1], n[3]];
  }
  const min = sym.endsWith("m");
  return triad(sp(min ? sym.slice(0, -1) : sym), min ? "min" : "maj");
}
export const chordName = (sym: string) => (/7/.test(sym) ? sym : sym.endsWith("m") ? `${sym.slice(0, -1)} minor` : `${sym} Major`);

export interface Sitting {
  notes: Spelled[];
  midis: number[];
  moves: number[];
}

/**
 * The closest sitting of `tones` to a hand on `from` (MIDI, bottom to top): every voice moves
 * as little as it can, the largest single move first, then the total.
 */
export function closest(from: number[], tones: Spelled[]): Sitting {
  let best: (Sitting & { max: number; total: number }) | null = null;
  for (let r = 0; r < tones.length; r++) {
    const ns = [...tones.slice(r), ...tones.slice(0, r)];
    for (let base = from[0] - 7; base <= from[0] + 7; base++) {
      if (mod12(base - pc(ns[0])) !== 0) continue;
      const ms = stackUp(ns, base);
      const moves = ms.map((m, i) => m - from[i]);
      const max = Math.max(...moves.map(Math.abs));
      const total = moves.reduce((s, d) => s + Math.abs(d), 0);
      if (!best || max < best.max || (max === best.max && total < best.total)) best = { notes: ns, midis: ms, moves, max, total };
    }
  }
  return best!;
}

/** A row led from its first chord in root position (from C4 up). */
export function leadRow(syms: string[], start?: Spelled[], shell = false): Sitting[] {
  const first = start ?? tonesOf(syms[0], shell);
  const out: Sitting[] = [{ notes: first, midis: stackUp(first, 60), moves: first.map(() => 0) }];
  for (const s of syms.slice(1)) out.push(closest(out[out.length - 1].midis, tonesOf(s, shell)));
  return out;
}

const MOVE_WORD: Record<number, string> = { 0: "stays", 1: "up a half step", 2: "up a whole step", [-1]: "down a half step", [-2]: "down a whole step" };
const MOVE_TOKENS = ["stays", "up a half step", "up a whole step", "down a half step", "down a whole step"];

/** "C and E", "G", "none": the notes two chords share, in the first chord's order. */
const listed = (ns: Spelled[]) => (ns.length === 0 ? "none" : ns.length === 1 ? noteName(ns[0]) : `${ns.slice(0, -1).map(noteName).join(", ")} and ${noteName(ns[ns.length - 1])}`);
function shareChoice(x: Spelled[], y: Spelled[]) {
  const shared = x.filter((n) => y.some((m) => sameNote(m, n)));
  const right = listed(shared);
  const pool = [right, "none", listed(x), listed(y), ...(shared.length === 2 ? [listed([shared[0]])] : []), listed([x[0]]), listed(x.slice(1))];
  const options = [...new Set(pool)].slice(0, 4);
  const count = (o: string) => (o === "none" ? 9 : o.split(/, | and /).length);
  options.sort((a, b) => count(a) - count(b));
  return { shared, right, options };
}

/** What each voice of a change does, in words: "C stays; E up to F; G up to A". */
const motion = (from: Spelled[], to: Sitting) => from.map((n, i) => (to.moves[i] === 0 ? `${noteName(n)} stays` : `${noteName(n)} ${to.moves[i] > 0 ? "up" : "down"} to ${noteName(to.notes[i])}`)).join("; ");

function sittingWhy(from: Spelled[], fromMidis: number[], sym: string, best: Sitting) {
  const tones = tonesOf(sym);
  return (g: Given) => {
    if (g.kind !== "notes" || g.notes.length !== tones.length) return "";
    const isChord = g.notes.every((n) => tones.some((t) => sameNote(t, n))) && tones.every((t) => g.notes.some((n) => sameNote(n, t)));
    if (!isChord) return `Spell ${chordName(sym)} first: ${said(tones)}. Then sit it as close to ${said(from)} as you can.`;
    // Their sitting, placed where the hand is: which voice has to jump?
    let worst = { i: -1, d: 0 };
    let last = fromMidis[0] - 8;
    g.notes.forEach((n, i) => {
      let m = fromMidis[i] - 6 + mod12(pc(n) - (fromMidis[i] - 6));
      if (m <= last) m += 12;
      last = m;
      const d = Math.abs(m - fromMidis[i]);
      if (d > worst.d) worst = { i, d };
    });
    if (worst.d > 2) return `In that sitting ${noteName(from[worst.i])} has to jump to ${noteName(g.notes[worst.i])}. Keep what the chords share and move the rest a half step or a whole step: ${motion(from, best)}.`;
    return `Close, but another sitting moves less: ${motion(from, best)}.`;
  };
}

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "share":
    case "stays": {
      // Exercise 1 and skill 1: the common tones. Exercise 4: the keys that stay orange.
      const x = tonesOf(a);
      const y = tonesOf(b);
      const { shared, right, options } = shareChoice(x, y);
      return {
        prompt: kind === "share" ? `${chordName(a)} and ${chordName(b)}: the notes both chords share?` : `From ${said(x)} to the closest ${chordName(b)}: which keys stay (orange)?`,
        answer: { kind: "choice", options, right: [right], cols: 2 },
        why: () => `${chordName(a)} is ${said(x)} and ${chordName(b)} is ${said(y)}. Keep only the notes found in both${shared.length ? "" : ": here there are none, so every note moves"}.`,
        label: kind === "share" ? `${a} and ${b} share` : `${a} to ${b}: what stays`,
        answerText: right,
      };
    }
    case "sit": {
      // Exercise 2, exercise 4, skill 2: the closest sitting from a hand already down.
      const from = notesOf(a);
      const fromMidis = stackUp(from, 60);
      const best = closest(fromMidis, tonesOf(b));
      return {
        prompt: `Your hand plays ${said(from)}. The closest ${chordName(b)}?`,
        help: "What can stay, stays; the rest moves by a step. Bottom to top.",
        show: { keys: { start: 60, octaves: 2, labels: false, marks: Object.fromEntries(fromMidis.map((m) => [m, "hint"])) } },
        answer: { kind: "notes", notes: best.notes, labels: BTM },
        why: sittingWhy(from, fromMidis, b, best),
        label: `${said(from)} to ${chordName(b)}`,
        sound: [...fromMidis, ...best.midis],
      };
    }
    case "how": {
      // Exercise 2's Moves column, page 2's What moved: each voice, in words.
      const from = notesOf(a);
      const best = closest(stackUp(from, 60), tonesOf(b));
      return {
        prompt: `${said(from)} to ${chordName(b)} as ${said(best.notes)}: what does each note do?`,
        answer: { kind: "seq", tokens: MOVE_TOKENS, right: best.moves.map((d) => MOVE_WORD[d]), labels: from.map(noteName) },
        why: () => `Line the two sittings up, bottom with bottom: ${motion(from, best)}.`,
        label: `What moves, ${said(from)} to ${chordName(b)}`,
        answerText: motion(from, best),
        sound: [...stackUp(from, 60), ...best.midis],
      };
    }
    case "row": {
      // Exercise 3, skills 3 and 7: lead a row of chords from C E G.
      const syms = a.split("-");
      const row = leadRow(syms);
      const ns = row.slice(1).flatMap((r) => r.notes);
      return {
        prompt: `From ${said(row[0].notes)}, lead ${syms.slice(1).join(", ")}.`,
        help: `Each chord's closest sitting to the one before, bottom to top.${syms.some((s) => /7/.test(s)) ? " G7 without its D." : ""}`,
        answer: { kind: "notes", notes: ns, labels: syms.slice(1).flatMap((s) => [s, "", ""]), cols: 3 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== ns.length) return "";
          const k = row.slice(1).findIndex((r, i) => !r.notes.every((n, j) => sameNote(n, g.notes[i * 3 + j])));
          if (k < 0) return "";
          const prev = row[k];
          return `Row ${k + 1}, ${chordName(syms[k + 1])}: from ${said(prev.notes)}, ${motion(prev.notes, row[k + 1])}.`;
        },
        label: `Lead ${syms.join(" ")}`,
        answerText: row.map((r) => said(r.notes)).join(", "),
        sound: row.flatMap((r) => r.midis),
      };
    }
    case "hear": {
      // Skill 6: led or jump.
      const led = a === "led";
      const [x, y] = b.split("-");
      const one = tonesOf(x);
      const start = stackUp(one, 60);
      const next = led ? closest(start, tonesOf(y)).midis : (() => {
        const t = tonesOf(y);
        const up = stackUp(t, start[0]);
        const down = up.map((m) => m - 12);
        const cost = (ms: number[]) => ms.reduce((s, m, i) => s + Math.abs(m - start[i]), 0);
        return cost(down) < cost(up) ? down : up;
      })();
      return {
        prompt: "Two chords. Led, or a jump?",
        help: "Led: the notes they share stay, the rest step. Jump: the whole hand moves.",
        show: { play: { chords: [start, next], stagger: 1.2 } },
        answer: { kind: "choice", options: ["led", "jump"], right: [a], cols: 2 },
        why: () => (led ? `${chordName(x)} to ${chordName(y)}, and the shared notes held still: led.` : `${chordName(x)} to ${chordName(y)}, both in root position: every note moved together, a jump.`),
        label: `Hear it (${chordName(x)} to ${chordName(y)})`,
        answerText: led ? "led" : "jump",
      };
    }
    case "loop": {
      // Page 2 (C), X2 (G and F): the 1 4 5 loop, the 7 chord without its 5th.
      const home = sp(a);
      const four = noteName(spellAbove(home, 3, 5));
      const five = noteName(spellAbove(home, 4, 7));
      const syms = [a, four, `${five}7`, a];
      const row = leadRow(syms);
      const ns = row.slice(1).flatMap((r) => r.notes);
      return {
        prompt: `The loop in ${a}: ${syms.join(", ")}, from ${said(row[0].notes)}.`,
        help: `Each sitting bottom to top. ${five}7 drops its 5th.`,
        answer: { kind: "notes", notes: ns, labels: syms.slice(1).flatMap((s) => [s, "", ""]), cols: 3 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== ns.length) return "";
          const k = row.slice(1).findIndex((r, i) => !r.notes.every((n, j) => sameNote(n, g.notes[i * 3 + j])));
          if (k < 0) return "";
          return `${syms[k + 1]}: from ${said(row[k].notes)}, ${motion(row[k].notes, row[k + 1])}.`;
        },
        label: `The loop in ${a}`,
        answerText: row.map((r) => said(r.notes)).join(", "),
        sound: row.flatMap((r) => r.midis),
      };
    }
    case "top": {
      // X3: the loop again, C on top.
      const syms = ["C", "F", "G7", "C"];
      const start = [sp("E"), sp("G"), sp("C")];
      const row = leadRow(syms, start);
      const ns = row.flatMap((r) => r.notes);
      return {
        prompt: "The loop C, F, G7, C with C, C, B, C on top.",
        help: "Each sitting bottom to top; no note moves more than a whole step.",
        answer: { kind: "notes", notes: ns, labels: syms.flatMap((s) => [s, "", ""]), cols: 3 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== ns.length) return "";
          if (!sameNote(g.notes[2], sp("C"))) return "C on top from the start: C Major with C on top is E G C.";
          const k = row.findIndex((r, i) => !r.notes.every((n, j) => sameNote(n, g.notes[i * 3 + j])));
          if (k <= 0) return "";
          return `${syms[k]}: from ${said(row[k - 1].notes)}, ${motion(row[k - 1].notes, row[k])}.`;
        },
        label: "The loop, C on top",
        answerText: row.map((r) => said(r.notes)).join(", "),
        sound: row.flatMap((r) => r.midis),
      };
    }
    case "melt": {
      // Page 2 (C), X1 (F and G): the shells of a 2 5 1, 3rd on the bottom to start.
      const home = sp(a);
      const syms = meltSyms(home);
      const row = leadRow(syms, undefined, true);
      const ns = row.flatMap((r) => r.notes);
      return {
        prompt: `The melt in ${a}: ${syms.join(", ")}. Right hand, the 3rd and the 7th, bottom to top.`,
        help: `${syms[0]} starts with its 3rd on the bottom.`,
        answer: { kind: "notes", notes: ns, labels: syms.flatMap((s) => [s, ""]), cols: 2 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== ns.length) return "";
          const k = row.findIndex((r, i) => !r.notes.every((n, j) => sameNote(n, g.notes[i * 2 + j])));
          if (k < 0) return "";
          if (k === 0) return `${syms[0]} is ${said(tonesOf(syms[0]))}: its 3rd, then its 7th.`;
          return `${syms[k]}: ${motion(row[k - 1].notes, row[k])}. One note stays; the other falls one key.`;
        },
        label: `The melt in ${a}`,
        answerText: row.map((r, i) => `${syms[i]} ${said(r.notes)}`).join("; "),
        sound: row.flatMap((r) => r.midis),
      };
    }
    case "melt2": {
      // Skill 5: at each change, what stays and what falls.
      const home = sp(a);
      const syms = meltSyms(home);
      const row = leadRow(syms, undefined, true);
      const k = Number(b);
      const stay = row[k].moves.findIndex((d) => d === 0);
      const fall = 1 - stay;
      return {
        prompt: `${syms[k - 1]} (${said(row[k - 1].notes)}) to ${syms[k]}: which note stays, and where does the other fall?`,
        answer: { kind: "notes", notes: [row[k].notes[stay], row[k].notes[fall]], labels: ["stays", "falls to"] },
        why: () => `${syms[k]} is ${said(tonesOf(syms[k], true))} as a shell. ${noteName(row[k - 1].notes[stay])} is in both; ${noteName(row[k - 1].notes[fall])} falls one key.`,
        label: `${syms[k - 1]} to ${syms[k]}`,
        answerText: `${noteName(row[k].notes[stay])} stays, ${noteName(row[k - 1].notes[fall])} falls to ${noteName(row[k].notes[fall])}`,
        sound: [...row[k - 1].midis, ...row[k].midis],
      };
    }
  }
  throw new Error(`T12: unknown item ${id}`);
}

/** The 2 5 1 of a major key: "Dm7", "G7", "Cmaj7". */
const meltSyms = (home: Spelled) => [`${noteName(spellAbove(home, 1, 2))}m7`, `${noteName(spellAbove(home, 4, 7))}7`, `${noteName(home)}maj7`];

const PAIRS = ["C:Am", "F:Dm", "G:Em", "C:G", "C:F", "F:G"];
const C_CHORDS = ["C", "F", "G", "Am", "Dm", "Em"];
const ROOT = (s: string) => said(tonesOf(s)).split(" ").join("-");
const allPairs = C_CHORDS.flatMap((x, i) => C_CHORDS.slice(i + 1).map((y) => `${x}:${y}`));
const sitPool = C_CHORDS.flatMap((x) => C_CHORDS.filter((y) => y !== x).map((y) => `sit:${ROOT(x)}:${y}`));
const ROWS = ["C-Am-F-G7-C", "C-G-Am-F-C", "C-F-Dm-G-C", "C-Em-F-G-C", "C-Am-Dm-G7-C", "C-F-G7-Am-C", "C-Em-Am-Dm-G7", "C-Dm-Em-F-G"];
const HEAR_A = ["led:C-F", "jump:G-C", "led:C-Am", "led:F-C", "jump:C-G", "led:Am-F"];
const HEAR_B = ["jump:C-F", "led:C-G", "jump:F-C", "jump:C-Am", "led:G-C", "led:Am-F"];
const hearPool = ["C-F", "G-C", "C-Am", "F-C", "C-G", "Am-F", "C-Em", "Am-Dm"].flatMap((p) => [`hear:led:${p}`, `hear:jump:${p}`]);

export const T12: Chapter = {
  id: "t12",
  code: "T12",
  title: "Voice Leading",
  pages: "book pages 147 to 153",
  steps: [
    {
      name: "The pages: keep what you can",
      blurb: "C to F the step way, the 1 4 5 loop, the melt, and the closest sitting from C Major.",
      sheet: ["how:C-E-G:F", "loop:C", "melt:C", ...["F", "G", "Am", "Em", "Dm"].flatMap((y) => [`sit:C-E-G:${y}`, `how:C-E-G:${y}`])],
      pool: [...sitPool, ...C_CHORDS.flatMap((x) => C_CHORDS.filter((y) => y !== x).map((y) => `how:${ROOT(x)}:${y}`)), "loop:C", "melt:C"],
      perRound: 10,
    },
    {
      name: "1 What stays",
      blurb: "Six pairs: the notes both chords share, or none.",
      sheet: PAIRS.map((p) => `share:${p}`),
      pool: allPairs.map((p) => `share:${p}`),
      perRound: 8,
    },
    {
      name: "2 The closest sitting, from G Major",
      blurb: "Your hand on G B D. Next: C Major, E minor, A minor, D minor, F Major.",
      sheet: ["C", "Em", "Am", "Dm", "F"].flatMap((y) => [`sit:G-B-D:${y}`, `how:G-B-D:${y}`]),
      pool: sitPool,
      perRound: 8,
    },
    {
      name: "3 Lead a whole row",
      blurb: "Row A and row B from C E G.",
      sheet: ["row:C-Am-F-G7-C", "row:C-G-Am-F-C"],
      pool: ROWS.map((r) => `row:${r}`),
      perRound: 3,
    },
    {
      name: "4 Color the step",
      blurb: "From C E G: the closest A minor and D minor, and the keys that stay.",
      sheet: ["sit:C-E-G:Am", "stays:C:Am", "sit:C-E-G:Dm", "stays:C:Dm"],
    },
    {
      name: "5 The loop, the melt and the ear",
      blurb: "Written here, played in the lesson: the loop, the melt's two changes, led or jump.",
      sheet: ["loop:C", "melt2:C:1", "melt2:C:2", ...HEAR_A.slice(0, 4).map((h) => `hear:${h}`)],
      pool: ["loop:C", "melt2:C:1", "melt2:C:2", ...hearPool],
      perRound: 8,
    },
    {
      name: "X1 The melt in two more keys",
      blurb: "Extra credit: the 2 5 1 shells in F and in G.",
      sheet: ["melt:F", "melt:G"],
      pool: ["C", "F", "G", "D", "B♭", "A", "E♭"].map((k) => `melt:${k}`),
      perRound: 3,
    },
    {
      name: "X2 The loop in G and in F",
      blurb: "Extra credit: from G B D and from F A C.",
      sheet: ["loop:G", "loop:F"],
      pool: ["C", "G", "F", "D", "B♭", "A", "E♭"].map((k) => `loop:${k}`),
      perRound: 3,
    },
    {
      name: "X3 Choose the top note",
      blurb: "Extra credit: the loop with C, C, B, C on top.",
      sheet: ["top"],
    },
  ],
  skills: {
    A: [
      ...["C:Am", "F:Dm", "G:Em", "F:G"].map((p) => `share:${p}`),
      ...["F", "G", "Am", "Em", "Dm"].map((y) => `sit:C-E-G:${y}`),
      "row:C-Am-F-G7-C",
      "loop:C",
      "melt2:C:1",
      "melt2:C:2",
      ...HEAR_A.map((h) => `hear:${h}`),
      "row:C-G-Am-F-C",
    ],
    B: [
      ...["C:Em", "C:G", "Dm:F", "C:Dm"].map((p) => `share:${p}`),
      ...["C", "Dm", "G", "Am", "Em"].map((y) => `sit:F-A-C:${y}`),
      "row:C-F-Dm-G-C",
      "loop:C",
      "melt2:C:1",
      "melt2:C:2",
      ...HEAR_B.map((h) => `hear:${h}`),
      "row:C-Em-F-G-C",
    ],
  },
  atLesson:
    "Skills 2 to 5 are played: the closest sitting at the keys, the rows and the loop with the left hand on the roots and no stop, the melt said aloud as you play it; here you write them. Exercise 5 and Extra Credit X2, X3 and X4 are played in the lesson.",
  item,
};
