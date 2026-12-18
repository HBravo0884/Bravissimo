import { keysBetween, noteName, pc, qualityOf, sameNote, triad, type Quality, type Spelled } from "../music/triads";
import type { BookItem, Chapter, Given } from "./model";
import { intervalByCount, intervalByShort, INTERVALS, inPosition, POSITION_NAME, POSITION_SHORT, sp, stackUp } from "./common";

/** Inversions (T07), book pages 75 to 81. Answers: Skills Check Key pages 18 and 19. */

const QN: Record<string, string> = { maj: "Major", min: "Minor" };
const chordOf = (root: Spelled, q: Quality) => `${noteName(root)} ${QN[q]}`;
const notesOf = (s: string) => s.split("-").map(sp);
const said = (ns: Spelled[]) => ns.map(noteName).join(" ");

/** Root, quality and position of three notes written bottom to top. */
function reading(ns: Spelled[]): { root: Spelled; q: Quality; pos: number } {
  const [b, m, t] = ns;
  const tries: [Spelled[], number][] = [
    [[b, m, t], 0],
    [[t, b, m], 1],
    [[m, t, b], 2],
  ];
  for (const [rp, pos] of tries) {
    const q = qualityOf(rp);
    if (q === "maj" || q === "min") return { root: rp[0], q, pos };
  }
  throw new Error(`T07: not a major or minor triad: ${said(ns)}`);
}

/** Chart symbol: C/E, Em/G. */
const chartSym = (root: Spelled, q: Quality, bass: Spelled) => `${noteName(root)}${q === "min" ? "m" : ""}/${noteName(bass)}`;
const NUMS = ["5/3", "6", "6/4"];

/** The nearest position of a chord from a hand already on `start` (fewest keys moved in all). */
export function nearest(start: Spelled[], root: Spelled, q: Quality) {
  const from = stackUp(start, 55);
  let best = { pos: 0, cost: Infinity, notes: [] as Spelled[], midis: [] as number[] };
  const costs: number[] = [];
  for (const pos of [0, 1, 2]) {
    const ns = inPosition(root, q, pos);
    let low = Infinity;
    let lowMidis: number[] = [];
    for (let base = from[0] - 7; base <= from[0] + 7; base++) {
      if ((base - pc(ns[0])) % 12 !== 0) continue;
      const ms = stackUp(ns, base);
      const c = ms.reduce((s, m, i) => s + Math.abs(m - from[i]), 0);
      if (c < low) {
        low = c;
        lowMidis = ms;
      }
    }
    costs[pos] = low;
    if (low < best.cost) best = { pos, cost: low, notes: ns, midis: lowMidis };
  }
  return { ...best, costs };
}

/** Interval names for a flip question: the right one, the usual slips, then neighbors in the table. */
function flipOptions(from: number, to: number): string[] {
  const right = intervalByCount(to).name;
  const kept = right.startsWith("Minor") ? right.replace("Minor", "Major") : right.startsWith("Major") ? right.replace("Major", "Minor") : "";
  const set = new Set([right, intervalByCount(from).name, ...(kept ? [kept] : [])]);
  for (const d of [1, -1, 2, -2, 3, -3]) {
    if (set.size >= 4) break;
    const n = to + d;
    if (n >= 0 && n <= 10) set.add(intervalByCount(n).name);
  }
  return INTERVALS.filter((i) => set.has(i.name)).map((i) => i.name);
}

function flipWhy(fromName: string, rightName: string) {
  return (g: Given) => {
    if (g.kind !== "choice") return "";
    if (g.value === fromName) return "Send the bottom note up an octave and the interval turns inside out. The two numbers add up to 9.";
    const sameKind = (x: string) => x.split(" ")[0];
    if (rightName !== "Tritone" && g.value.split(" ")[1] === rightName.split(" ")[1] && sameKind(g.value) !== sameKind(rightName))
      return "The number is right. Now the quality: major and minor trade places, perfect stays perfect.";
    return "The numbers add up to 9: a 3rd flips to a 6th, a 2nd to a 7th, a 4th to a 5th. The tritone lands on itself.";
  };
}

const ROWS9 = ["root", "root", "root", "1st", "1st", "1st", "2nd", "2nd", "2nd"];
const BTM = ["bottom", "middle", "top"];
const BASS = ["C", "G/B", "Am", "Em/G", "F", "C/E", "Dm", "G"];

function item(id: string): BookItem {
  const [kind, a, b, c] = id.split(":");
  switch (kind) {
    case "tri": {
      // Exercise 1, skills 1 and 2: one chord in all three positions.
      const root = sp(a);
      const q = b as Quality;
      const rows = [0, 1, 2].map((p) => inPosition(root, q, p));
      const ns = rows.flat();
      return {
        prompt: `${chordOf(root, q)}, all three positions.`,
        help: "Bottom to top. Row 1 root position, row 2 first inversion, row 3 second.",
        answer: { kind: "notes", notes: ns, labels: ROWS9, cols: 3 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 9) return "";
          const row = rows.findIndex((r, i) => !r.every((n, k) => sameNote(n, g.notes[i * 3 + k])));
          if (row < 0) return "";
          const mine = g.notes.slice(row * 3, row * 3 + 3);
          const dropped = mine.find((x, k) => x.letter === rows[row][k].letter && x.acc !== rows[row][k].acc);
          if (dropped) {
            const want = ns.find((n) => n.letter === dropped.letter)!;
            return `${chordOf(root, q)} has ${noteName(want)}, not ${noteName(dropped)}. In every position the notes trade places, but none of them changes.`;
          }
          const other = rows.findIndex((r) => r.every((n, k) => sameNote(n, mine[k])));
          if (other >= 0 && other !== row) return `Row ${row + 1} is ${POSITION_NAME[row]}; you wrote ${POSITION_NAME[other]}. Each time, the bottom note leaps to the top.`;
          if (row === 0) return `Row 1 is root position: spell ${chordOf(root, q)}, root on the bottom.`;
          return `Row ${row + 1}, ${POSITION_NAME[row]}: take the row above and move its lowest note up an octave.`;
        },
        label: `${chordOf(root, q)}, three ways`,
        sound: stackUp(rows[0], 55),
      };
    }
    case "pos": {
      // Skill 3: write one position.
      const root = sp(a);
      const q = b as Quality;
      const p = Number(c);
      const ns = inPosition(root, q, p);
      return {
        prompt: `${chordOf(root, q)}, ${POSITION_NAME[p]}: its notes, bottom to top.`,
        answer: { kind: "notes", notes: ns, labels: BTM },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 3) return "";
          const other = [0, 1, 2].find((x) => inPosition(root, q, x).every((n, k) => sameNote(n, g.notes[k])));
          if (other !== undefined) return `That is ${POSITION_NAME[other]}. First inversion puts the 3 on the bottom, second puts the 5 there.`;
          return `Spell ${chordOf(root, q)} first (${said(triad(root, q))}), then start from the note the position puts on the bottom.`;
        },
        label: `${chordOf(root, q)}, ${POSITION_SHORT[p]}`,
        sound: stackUp(ns, 55),
      };
    }
    case "name": {
      // Exercise 2, X1, skill 4: name the chord and its position.
      const ns = notesOf(a);
      const { root, q, pos } = reading(ns);
      const right = `${chordOf(root, q)}, ${POSITION_SHORT[pos]}`;
      const flipQ: Quality = q === "maj" ? "min" : "maj";
      const opts = new Set([0, 1, 2].map((p) => `${chordOf(root, q)}, ${POSITION_SHORT[p]}`));
      opts.add(`${chordOf(root, flipQ)}, ${POSITION_SHORT[pos]}`);
      if (pos !== 0) opts.add(`${chordOf(ns[0], q)}, root`);
      const pic = b === "pic";
      const midis = stackUp(ns, 60);
      return {
        prompt: pic ? "Which chord, in which position?" : `${said(ns)}: which chord, in which position?`,
        help: pic ? "Bottom to top on the keys." : b === "gap" ? "Find the wide gap (4 keys in between): the root sits just above it. No wide gap: the root is on the bottom." : "Skip-a-letter order finds the root.",
        show: pic ? { keys: { start: 60, octaves: 2, marks: Object.fromEntries(midis.map((m) => [m, "tone"])) } } : undefined,
        answer: { kind: "choice", options: [...opts].sort(), right: [right], cols: 2 },
        why: (g) => {
          if (g.kind !== "choice") return "";
          if (g.value.startsWith(chordOf(root, q) + ","))
            return `The root, ${noteName(root)}, is ${pos === 0 ? "on the bottom" : pos === 1 ? "on top" : "in the middle"}. Root on the bottom: root position. On top: first inversion. In the middle: second.`;
          if (g.value.startsWith(chordOf(root, flipQ) + ","))
            return `The root is right. Count from ${noteName(root)} up to ${noteName(triad(root, q)[1])}: ${keysBetween(root, triad(root, q)[1])} keys in between, so it is ${QN[q].toLowerCase()}.`;
          return `The bottom key is not always the root. In skip-a-letter order the notes are ${said(triad(root, q))}, so the root is ${noteName(root)}.`;
        },
        label: pic ? `Picture: ${said(ns)}` : `Name ${said(ns)}`,
        sound: midis,
      };
    }
    case "chart": {
      // Exercise 3 and skill 5: chart name and the book's numbers.
      const root = sp(a);
      const q = b as Quality;
      const p = Number(c);
      const t = triad(root, q);
      const bass = t[p];
      const other = p === 1 ? 2 : 1;
      const right = `${chartSym(root, q, bass)}, ${NUMS[p]}`;
      const swapped = `${noteName(bass)}${q === "min" ? "m" : ""}/${noteName(root)}, ${NUMS[p]}`;
      const opts = [right, `${chartSym(root, q, t[other])}, ${NUMS[other]}`, swapped, `${chartSym(root, q, bass)}, ${NUMS[other]}`];
      return {
        prompt: `${chordOf(root, q)}, ${POSITION_NAME[p]}: the chart name and the numbers?`,
        answer: { kind: "choice", options: opts.sort(), right: [right], cols: 2 },
        why: (g) => {
          if (g.kind !== "choice") return "";
          if (g.value === swapped) return `In a chart name the bass comes after the slash: ${chordOf(root, q)} over ${noteName(bass)} is ${chartSym(root, q, bass)}.`;
          if (g.value.startsWith(chartSym(root, q, bass))) return "First inversion has a 6th above the bottom note: 6. Second has a 6th and a 4th: 6/4.";
          return `${POSITION_NAME[p][0].toUpperCase() + POSITION_NAME[p].slice(1)} puts the ${p === 1 ? 3 : 5} on the bottom: ${noteName(bass)}.`;
        },
        label: `Chart name, ${chordOf(root, q)} ${POSITION_SHORT[p]}`,
        sound: stackUp(inPosition(root, q, p), 55),
      };
    }
    case "slash": {
      // Exercise 3, second row: a slash chord's notes.
      const [chord, bassName] = a.split("/");
      const q: Quality = chord.endsWith("m") ? "min" : "maj";
      const root = sp(q === "min" ? chord.slice(0, -1) : chord);
      const t = triad(root, q);
      const p = t.findIndex((n) => sameNote(n, sp(bassName)));
      const ns = inPosition(root, q, p);
      return {
        prompt: `${a}: its notes, bottom to top.`,
        answer: { kind: "notes", notes: ns, labels: BTM },
        why: (g) => {
          if (g.kind === "notes" && g.notes.length === 3 && sameNote(g.notes[0], root) && p !== 0)
            return `In a chart name the bass comes after the slash: ${bassName} on the bottom, then the rest of ${chordOf(root, q)} above it.`;
          return `Spell ${chordOf(root, q)} (${said(t)}), then start it from ${bassName}.`;
        },
        label: `Notes of ${a}`,
        sound: stackUp(ns, 55),
      };
    }
    case "flip":
    case "flipq": {
      // Exercise 4 (two notes) and skill 7 (a name): flip the interval.
      const from = kind === "flip" ? keysBetween(sp(a), sp(b)) : intervalByShort(a).n;
      const to = from === 5 ? 5 : 10 - from;
      const fromName = intervalByCount(from).name;
      const rightName = intervalByCount(to).name;
      return {
        prompt: kind === "flip" ? `${a} up to ${b} is a ${fromName}. Flip it: ${b} up to ${a} is?` : `Flip a ${fromName}. What do you get?`,
        answer: { kind: "choice", options: flipOptions(from, to), right: [rightName], cols: 2 },
        why: flipWhy(fromName, rightName),
        label: kind === "flip" ? `Flip ${a} up to ${b}` : `Flip a ${fromName}`,
        sound: kind === "flip" ? stackUp([sp(b), sp(a)], 60) : undefined,
      };
    }
    case "near": {
      // Skill 6 (and exercise 5's eyes-up moves): the nearest position.
      const start = notesOf(a);
      const root = sp(b);
      const q = c as Quality;
      const best = nearest(start, root, q);
      return {
        prompt: `Your hand is on ${said(start)}. Move to ${chordOf(root, q)} the nearest way.`,
        help: "Keep what the two chords share; move the rest as little as you can. Bottom to top.",
        answer: { kind: "notes", notes: best.notes, labels: BTM },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 3) return "";
          const p = [0, 1, 2].find((x) => inPosition(root, q, x).every((n, k) => sameNote(n, g.notes[k])));
          if (p !== undefined) return `That is ${chordOf(root, q)}, but ${POSITION_NAME[p]} moves your hand ${best.costs[p]} keys in all; ${POSITION_NAME[best.pos]} moves it only ${best.cost}.`;
          return `Spell ${chordOf(root, q)} (${said(triad(root, q))}). Keep the notes it shares with ${said(start)} and move the others to the closest key.`;
        },
        label: `${said(start)} to ${chordOf(root, q)}`,
        sound: best.midis,
      };
    }
    case "xpos": {
      // X2: which position is this slash chord?
      const [chord, bassName] = a.split("/");
      const q: Quality = chord.endsWith("m") ? "min" : "maj";
      const root = sp(q === "min" ? chord.slice(0, -1) : chord);
      const t = triad(root, q);
      const p = t.findIndex((n) => sameNote(n, sp(bassName)));
      return {
        prompt: `${a}: which position?`,
        answer: { kind: "choice", options: ["root", "first", "second"], right: [POSITION_SHORT[p]], cols: 3 },
        why: () => `${bassName} is the ${p === 1 ? 3 : 5} of ${chordOf(root, q)}. The 3 on the bottom is first inversion; the 5 on the bottom is second.`,
        label: `Position of ${a}`,
        sound: stackUp(inPosition(root, q, p), 55),
      };
    }
    case "bass":
      return {
        prompt: `${BASS.join("  ")}: the bass notes, in order.`,
        help: "The left hand plays the note after the slash; with no slash, the root.",
        answer: { kind: "notes", notes: ["C", "B", "A", "G", "F", "E", "D", "G"].map(sp), labels: BASS },
        why: () => "The bass is the note after the slash. With no slash it is the chord's own letter: Am is A, Dm is D.",
        label: "The walking bass",
        sound: [48, 47, 45, 43, 41, 40, 38, 43],
      };
    case "x3": {
      // X3: our count of a pair that flips; each pair adds to 10.
      const n = keysBetween(sp(a), sp(b));
      return {
        prompt: `${a} up to ${b}: how many keys in between?`,
        help: "Our count: black and white keys in between, never the two you play.",
        answer: { kind: "number", n, from: 0, to: 11 },
        why: (g) => {
          if (g.kind !== "number") return "";
          if (g.n === n + 1) return "One too many: you counted the moves. Count only the keys in between.";
          if (g.n === n + 2) return "That counts the two keys you play as well. Count only the keys in between.";
          return `Start just above ${a} and count every key, black and white, until the one before ${b}.`;
        },
        label: `${a} up to ${b}`,
        sound: stackUp([sp(a), sp(b)], 60),
      };
    }
  }
  throw new Error(`T07: unknown item ${id}`);
}

const pics = ["C-F-A", "C-E-A", "D-F-A"].map((n) => `name:${n}:pic`);
const ex2 = [...pics, "name:F♯-A-D", "name:B-D-G", "name:B-E-G"];
const x1 = ["A♭-C-F", "B♭-E♭-G", "D♯-F♯-B", "G-C-E♭", "C♯-E-A", "F-B♭-D"].map((n) => `name:${n}:gap`);
const MAJORS = ["C", "D", "E", "F", "G", "A", "B♭", "E♭"];
const MINORS = ["A", "D", "E", "C", "G", "B", "F♯"];
const namePool = [
  ...MAJORS.flatMap((r) => [0, 1, 2].map((p) => inPosition(sp(r), "maj", p))),
  ...MINORS.flatMap((r) => [0, 1, 2].map((p) => inPosition(sp(r), "min", p))),
].map((ns) => `name:${ns.map(noteName).join("-")}`);

export const T07: Chapter = {
  id: "t07",
  code: "T07",
  title: "Inversions",
  pages: "book pages 75 to 81",
  steps: [
    {
      name: "1 Build all three positions",
      blurb: "F Major, D Major and A Minor: root position, first and second inversion.",
      sheet: ["tri:F:maj", "tri:D:maj", "tri:A:min"],
      pool: [...MAJORS.map((r) => `tri:${r}:maj`), ...MINORS.map((r) => `tri:${r}:min`)],
      perRound: 4,
    },
    {
      name: "2 Name the chord and its position",
      blurb: "Three pictures and three written chords.",
      sheet: ex2,
      pool: namePool,
      perRound: 8,
    },
    {
      name: "3 Chart names and the little numbers",
      blurb: "Slash names, 6 and 6/4, and what a slash chord holds.",
      sheet: ["chart:G:maj:1", "chart:F:maj:2", "chart:D:maj:1", "chart:A:maj:2", "slash:C/E", "slash:G/D", "slash:F/A"],
      pool: [
        ...["C", "G", "F", "D", "A", "E", "B♭"].flatMap((r) => [1, 2].map((p) => `chart:${r}:maj:${p}`)),
        ...["A", "D", "E"].flatMap((r) => [1, 2].map((p) => `chart:${r}:min:${p}`)),
        ...["C/E", "G/D", "F/A", "G/B", "D/F♯", "C/G", "Am/C", "Em/G", "Dm/A", "F/C"].map((s) => `slash:${s}`),
      ],
      perRound: 8,
    },
    {
      name: "4 Flip the interval",
      blurb: "Send the bottom note up an octave, name the flip, check it by nines.",
      sheet: ["flip:C:E", "flip:D:A", "flip:G:F", "flip:E:C♯", "flip:B:C", "flip:F:B"],
      pool: [
        ...["flip:C:E", "flip:D:A", "flip:G:F", "flip:E:C♯", "flip:B:C", "flip:F:B", "flip:C:G", "flip:E:G", "flip:A:F", "flip:D:C", "flip:F:B♭", "flip:C:A"],
        ...["m2", "M2", "m3", "M3", "P4", "TT", "P5", "m6", "M6", "m7", "M7"].map((s) => `flipq:${s}`),
      ],
      perRound: 8,
    },
    {
      name: "X1 The wide gap points to the root",
      blurb: "Extra credit: six chords, named by the gap.",
      sheet: x1,
      pool: namePool.map((x) => `${x}:gap`),
      perRound: 6,
    },
    {
      name: "X2 Slash chords walk the bass",
      blurb: "Extra credit: the bass line, and the position of three slash chords.",
      sheet: ["bass", "xpos:G/B", "xpos:Em/G", "xpos:C/E"],
    },
    {
      name: "X3 Why nine",
      blurb: "Extra credit: our count for three pairs that flip.",
      sheet: ["x3:D:F", "x3:F:D", "x3:G:E", "x3:E:G", "x3:A:D", "x3:D:A"],
      pool: ["x3:D:F", "x3:F:D", "x3:G:E", "x3:E:G", "x3:A:D", "x3:D:A", "x3:C:E", "x3:E:C", "x3:C:G", "x3:G:C", "x3:B:F", "x3:F:B"],
      perRound: 6,
    },
  ],
  skills: {
    A: [
      "tri:C:maj", "tri:F:maj", "tri:G:maj",
      "tri:D:min", "tri:E:min", "tri:A:min",
      "pos:F:maj:1", "pos:D:min:2", "pos:G:maj:2", "pos:E:min:1",
      "name:A-D-F", "name:G-C-E", "name:A-C-F", "name:D-G-B",
      "chart:C:maj:1", "chart:G:maj:2", "chart:F:maj:1", "chart:D:maj:2",
      "near:C-E-G:F:maj", "near:C-E-G:G:maj", "near:C-E-G:A:min", "near:C-E-G:E:min",
      "flipq:M3", "flipq:P4", "flipq:m7", "flipq:M6",
    ],
    B: [
      "tri:D:maj", "tri:A:maj", "tri:E:maj",
      "tri:C:min", "tri:G:min", "tri:B:min",
      "pos:A:min:1", "pos:C:maj:2", "pos:D:maj:1", "pos:F:maj:2",
      "name:E-G-C", "name:D-G-B♭", "name:D-F♯-A", "name:E-A-C",
      "chart:G:maj:1", "chart:C:maj:2", "chart:D:maj:1", "chart:F:maj:2",
      "near:G-B-D:C:maj", "near:G-B-D:D:maj", "near:G-B-D:E:min", "near:G-B-D:B:min",
      "flipq:m3", "flipq:P5", "flipq:M2", "flipq:TT",
    ],
  },
  atLesson:
    "Skills 1 and 2 are played with the right hand (fingers 1 3 5, 1 2 5, 1 3 5), naming the root as you go, and skill 6 is played eyes up; here you write them. Exercise 5, the X2 chart at the piano and X4 (the ear drill, a run seen on its screen) are checked in the lesson.",
  item,
};
