import { noteName, sameNote, spellAbove, type Spelled } from "../music/triads";
import type { BookItem, Chapter, Given } from "./model";
import { sp, stackUp } from "./common";
import { GAPS, parseSymbol, seventh, SEVENTH_NAME, symbolOf, type Seventh } from "./t08";

/** ii V7 I in Major and Minor (T15), book pages 154 to 160. Answers: Skills Check Key pages 37 and 38. */

const said = (ns: Spelled[]) => ns.map(noteName).join(" ");
/** The three chords of a ii V I: in a major key m7, 7, maj7; in a minor key ø, 7, m7. */
function twoFiveOne(key: Spelled, minor: boolean): { root: Spelled; s: Seventh }[] {
  return [
    { root: spellAbove(key, 1, 2), s: minor ? "hdim" : "m7" },
    { root: spellAbove(key, 4, 7), s: "dom7" },
    { root: key, s: minor ? "m7" : "maj7" },
  ];
}
const keyOf = (k: string) => ({ key: sp(k.endsWith("m") ? k.slice(0, -1) : k), minor: k.endsWith("m") });
const keyName = (key: Spelled, minor: boolean) => `${noteName(key)} ${minor ? "minor" : "major"}`;
const STEP = ["2", "5", "1"];
const guide = (c: { root: Spelled; s: Seventh }) => {
  const n = seventh(c.root, c.s);
  return [n[1], n[3]];
};

/** Which chord of the given row (four slots each) is wrong first, and why, in plain words. */
function rowWhy(key: Spelled, minor: boolean, chords: { root: Spelled; s: Seventh }[], size: number) {
  return (g: Given) => {
    if (g.kind !== "notes" || g.notes.length !== chords.length * size) return "";
    const want = chords.map((c) => (size === 4 ? seventh(c.root, c.s) : guide(c)));
    const k = want.findIndex((ns, i) => !ns.every((n, j) => sameNote(n, g.notes[i * size + j])));
    if (k < 0) return "";
    const c = chords[k];
    const sym = symbolOf(c.root, c.s);
    if (size === 2) return `${sym}: its 3rd, then its 7th. The root and the 5th stay out of the shell.`;
    if (!sameNote(g.notes[k * size], c.root)) return `${sym} sits on step ${STEP[k]} of ${keyName(key, minor)}: start it on ${noteName(c.root)}.`;
    return `${sym} is ${SEVENTH_NAME[c.s].toLowerCase()}: ${GAPS[c.s].join(" ")} keys in between, bottom to top.`;
  };
}

function landOptions(chain: { root: Spelled; s: Seventh }[]): { right: string; options: string[] } {
  const [ii, v, i] = chain;
  const minor = i.s === "m7";
  const right = keyName(i.root, minor);
  const set = new Set([right, keyName(v.root, false), keyName(i.root, !minor), keyName(ii.root, true), keyName(minor ? spellAbove(i.root, 2, 3) : spellAbove(i.root, 5, 9), !minor)]);
  const options = [...set].slice(0, 4).sort();
  return { right, options };
}

/** Charts as page 4 and the Circle of Fifths sheet print them. */
const CHAINS: Record<string, string> = {
  fly: "Am-Dm-G-C-F-Bø-E7-Am",
  sunday: "Dm7-G7-Cmaj7",
  autumn: "Cm7-F7-B♭maj7-E♭maj7-Aø-D7-Gm",
  still: "Dm7-G7-C-Bø-E7-Am",
};
/** A chart symbol's root and whether it can be a ii (minor or ø), a V (major or 7) or a landing. */
function chartChord(sym: string) {
  const m = /^([A-G][♯♭]?)(.*)$/.exec(sym)!;
  const rest = m[2];
  const minorish = rest === "m" || rest === "m7" || rest === "ø";
  return { root: sp(m[1]), minorish, minor: rest === "m" || rest === "m7" };
}
/** Where a ii V I lands in a chart: two roots each a 4th up, a minor-type ii, a major-type V. */
function landingIn(chain: string[], minor: boolean) {
  return chain.findIndex((s, k) => {
    if (k < 2) return false;
    const [ii, v, i] = [chain[k - 2], chain[k - 1], s].map(chartChord);
    const up4 = (x: Spelled, y: Spelled) => sameNote(spellAbove(x, 3, 5), y);
    return ii.minorish && !v.minorish && up4(ii.root, v.root) && up4(v.root, i.root) && i.minor === minor;
  });
}
const SONG: Record<string, string> = { fly: "Fly Me to the Moon", sunday: "Sunday Morning", autumn: "Autumn Leaves", still: "Still Got the Blues" };

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "say":
    case "msay": {
      // Skill 1, page 1 and page 3's twelve keys: the three chord names.
      const minor = kind === "msay";
      const key = sp(a);
      const chords = twoFiveOne(key, minor);
      const right = chords.map((c) => symbolOf(c.root, c.s));
      const wrong = [symbolOf(chords[0].root, minor ? "m7" : "dom7"), symbolOf(chords[1].root, "m7"), symbolOf(key, minor ? "maj7" : "dom7")];
      return {
        prompt: `${keyName(key, minor)}: its ii V${minor ? " i" : " I"}, in order.`,
        answer: { kind: "seq", tokens: [...right, ...wrong].sort(), right, labels: minor ? ["ii", "V", "i"] : ["ii", "V", "I"] },
        why: () =>
          minor
            ? `Steps 2, 5 and 1 of ${noteName(key)} minor: the 2 is half-diminished, the 5 a dominant 7 with the raised 7th, the 1 minor 7.`
            : `Steps 2, 5 and 1 of ${noteName(key)} major with their sevenths: m7, 7, maj7, in every major key.`,
        label: `ii V I in ${keyName(key, minor)}`,
        answerText: right.join(" "),
        sound: chords.flatMap((c) => stackUp(seventh(c.root, c.s), 55)),
      };
    }
    case "build":
    case "mbuild": {
      // Exercises 1 and 4, skills 2 and 6: the three chords with their notes.
      const minor = kind === "mbuild";
      const key = sp(a);
      const chords = twoFiveOne(key, minor);
      const syms = chords.map((c) => symbolOf(c.root, c.s));
      return {
        prompt: `${keyName(key, minor)}: ${syms.join(", ")}. Write each chord, bottom to top.`,
        help: minor ? "The ii is half-diminished; the V7 stays major." : "One chord to a row, root first.",
        answer: { kind: "notes", notes: chords.flatMap((c) => seventh(c.root, c.s)), labels: syms.flatMap((s) => [s, "", "", ""]), cols: 4 },
        why: rowWhy(key, minor, chords, 4),
        label: `${minor ? "Minor ii V i" : "ii V I"} in ${keyName(key, minor)}`,
        answerText: chords.map((c) => `${symbolOf(c.root, c.s)} ${said(seventh(c.root, c.s))}`).join("; "),
        sound: chords.flatMap((c) => stackUp(seventh(c.root, c.s), 55)),
      };
    }
    case "roots": {
      const key = sp(a);
      const chords = twoFiveOne(key, false);
      return {
        prompt: `${noteName(key)} major: the three roots of its ii V I.`,
        help: "The bass falls a 5th twice.",
        answer: { kind: "notes", notes: chords.map((c) => c.root), labels: ["ii", "V", "I"] },
        why: () => `Steps 2, 5 and 1 of ${noteName(key)} major.`,
        label: `Roots in ${noteName(key)} major`,
        sound: chords.map((c) => stackUp([c.root], 43)[0]),
      };
    }
    case "land": {
      // Exercise 2, skill 5, X3: which key is landing.
      const chain = a.split("-").map(parseSymbol);
      const { right, options } = landOptions(chain);
      const syms = chain.map((c) => symbolOf(c.root, c.s));
      return {
        prompt: `${syms.join("  ")}: which key is landing?`,
        help: b === "fly" ? "From the Fly Me to the Moon chain." : "The ii tells you major or minor.",
        answer: { kind: "choice", options, right: [right], cols: 2 },
        why: () => `The last chord is the landing, the I. ${chain[0].s === "hdim" ? "A ø on the ii means minor." : "An m7 on the ii means major."}`,
        label: `Landing: ${syms.join(" ")}`,
        sound: chain.flatMap((c) => stackUp(seventh(c.root, c.s), 55)),
      };
    }
    case "guide": {
      // Exercise 3: the 3rd and the 7th.
      const c = parseSymbol(a);
      const ns = seventh(c.root, c.s);
      return {
        prompt: `${a}: its guide tones, the 3rd and the 7th.`,
        answer: { kind: "notes", notes: [ns[1], ns[3]], labels: ["3rd", "7th"] },
        why: (g) => (g.kind === "notes" && g.notes.length === 2 && sameNote(g.notes[1], ns[2]) ? `That is the 5th. ${a} is ${said(ns)}: skip one more note for the 7th.` : `${a} is ${said(ns)}: take the 2nd and the 4th notes.`),
        label: `Guide tones of ${a}`,
        sound: stackUp([ns[1], ns[3]], 60),
      };
    }
    case "shells": {
      // Skill 3: the shells in a key, 3rd and 7th of each chord.
      const key = sp(a);
      const chords = twoFiveOne(key, false);
      const syms = chords.map((c) => symbolOf(c.root, c.s));
      return {
        prompt: `${noteName(key)} major, the shells: the 3rd and 7th of ${syms.join(", ")}.`,
        help: "Each row: the 3rd, then the 7th.",
        answer: { kind: "notes", notes: chords.flatMap(guide), labels: syms.flatMap((s) => [s, ""]), cols: 2 },
        why: rowWhy(key, false, chords, 2),
        label: `Shells in ${noteName(key)} major`,
        answerText: chords.map((c) => `${symbolOf(c.root, c.s)} ${said(guide(c))}`).join("; "),
        sound: chords.flatMap((c) => [stackUp([c.root], 43)[0], ...stackUp(guide(c), 60)]),
      };
    }
    case "flat6":
    case "raised7": {
      // Page 2's table: the flat 5 of the ii (the key's flat 6) and the 3rd of the V7 (the raised 7th).
      const key = sp(a);
      const chords = twoFiveOne(key, true);
      const c = kind === "flat6" ? chords[0] : chords[1];
      const n = seventh(c.root, c.s)[kind === "flat6" ? 2 : 1];
      const sym = symbolOf(c.root, c.s);
      return {
        prompt: kind === "flat6" ? `${noteName(key)} minor: the flat 5 of ${sym}, the key's flat 6?` : `${noteName(key)} minor: the 3rd of ${sym}, the raised 7th?`,
        answer: { kind: "notes", notes: [n] },
        why: () => (kind === "flat6" ? `${sym} is ${said(seventh(c.root, c.s))}: its 5th.` : `${sym} is ${said(seventh(c.root, c.s))}: its 3rd, a half step under ${noteName(key)}.`),
        label: `${kind === "flat6" ? "Flat 6" : "Raised 7th"} in ${noteName(key)} minor`,
        sound: stackUp(seventh(c.root, c.s), 55),
      };
    }
    case "mm": {
      // Skill 4: hear it, major or minor.
      const chain = a.split("-").map(parseSymbol);
      const minor = chain[0].s === "hdim";
      return {
        prompt: "A ii V I. Major or minor?",
        help: "Listen to the first chord: it tells you before the landing.",
        show: { play: { chords: chain.map((c) => [stackUp([c.root], 43)[0], ...stackUp(seventh(c.root, c.s), 55)]), stagger: 1.2 } },
        answer: { kind: "choice", options: ["major", "minor"], right: [minor ? "minor" : "major"], cols: 2 },
        why: () => `${chain.map((c) => symbolOf(c.root, c.s)).join(", ")}: ${minor ? "the ii is half-diminished, so a minor key is landing" : "the ii is m7, so a major key is landing"}.`,
        label: `Hear it (${chain.map((c) => symbolOf(c.root, c.s)).join(" ")})`,
        answerText: minor ? "minor" : "major",
      };
    }
    case "next": {
      // X1: round the circle, each I becoming the next key's V.
      const key = sp(a);
      const n = spellAbove(key, 3, 5);
      return {
        prompt: `Round the circle from ${noteName(key)} major: the next key?`,
        help: "The I of this key is the V of the next.",
        answer: { kind: "notes", notes: [n] },
        why: () => `Each key on page 3 sits a 5th below the one before: ${noteName(key)} is the 5 of the next key.`,
        label: `After ${noteName(key)} round the circle`,
        answerText: `${noteName(n)} major`,
      };
    }
    case "iiv": {
      // X4: the ii and V7 that would land in a key.
      const { key, minor } = keyOf(a);
      const [ii, v] = twoFiveOne(key, minor);
      const pair = (x: { root: Spelled; s: Seventh }, y: { root: Spelled; s: Seventh }) => `${symbolOf(x.root, x.s)} ${symbolOf(y.root, y.s)}`;
      const right = pair(ii, v);
      const up = twoFiveOne(spellAbove(key, 4, 7), minor);
      const options = [...new Set([right, pair({ root: ii.root, s: minor ? "m7" : "hdim" }, v), pair(up[0], up[1]), pair({ root: ii.root, s: "dom7" }, v)])].sort();
      return {
        prompt: `The ii and V7 that would land in ${keyName(key, minor)}?`,
        answer: { kind: "choice", options, right: [right], cols: 2 },
        why: () => `Steps 2 and 5 of ${keyName(key, minor)}. ${minor ? "In minor the ii is half-diminished." : "In major the ii is m7."}`,
        label: `ii V to ${keyName(key, minor)}`,
        sound: [ii, v].flatMap((c) => stackUp(seventh(c.root, c.s), 55)),
      };
    }
    case "spot": {
      // Skill 7, page 4: on a song's chart, where the ii V I lands.
      const chain = CHAINS[a].split("-");
      const minor = b === "minor";
      const k = landingIn(chain, minor);
      const options = [...new Set(chain)];
      return {
        prompt: `${SONG[a]}: ${chain.join("  ")}. Where does the ${minor ? "minor ii V i" : "major ii V I"} land?`,
        help: "Find the ii first; the landing is two chords later.",
        answer: { kind: "choice", options, right: [chain[k]], cols: 2 },
        why: () => `${chain[k - 2]} gets ready, ${chain[k - 1]} leans, ${chain[k]} lands.`,
        label: `${SONG[a]}: the ${minor ? "minor" : "major"} landing`,
        answerText: chain[k],
      };
    }
  }
  throw new Error(`T15: unknown item ${id}`);
}

const MAJOR_KEYS = ["C", "F", "B♭", "E♭", "A♭", "D♭", "G♭", "B", "E", "A", "D", "G"];
const MINOR_KEYS = ["A", "D", "G", "C", "E", "B", "F", "F♯"];
const chainOf = (key: string, minor: boolean) => twoFiveOne(sp(key), minor).map((c) => symbolOf(c.root, c.s)).join("-");
const landPool = [...MAJOR_KEYS.map((k) => `land:${chainOf(k, false)}`), ...MINOR_KEYS.map((k) => `land:${chainOf(k, true)}`)];
const guidePool = MAJOR_KEYS.flatMap((k) => chainOf(k, false).split("-")).map((s) => `guide:${s}`);

export const T15: Chapter = {
  id: "t15",
  code: "T15",
  title: "ii V7 I in Major and Minor",
  pages: "book pages 154 to 160",
  steps: [
    {
      name: "The pages: every key, and the minor ii V i",
      blurb: "The twelve keys round the circle, then the minor table: the ii's flat 5 and the V7's raised 7th.",
      sheet: [...MAJOR_KEYS.slice(0, 6).map((k) => `say:${k}`), ...["A", "D", "G", "C", "E"].flatMap((k) => [`msay:${k}`, `flat6:${k}`, `raised7:${k}`])],
      pool: [...MAJOR_KEYS.map((k) => `say:${k}`), ...MINOR_KEYS.flatMap((k) => [`msay:${k}`, `flat6:${k}`, `raised7:${k}`])],
      perRound: 10,
    },
    {
      name: "1 Build it in five keys",
      blurb: "F, G, B♭, E♭ and D major: the three chords with their notes, then the roots.",
      sheet: ["F", "G", "B♭", "E♭", "D"].flatMap((k) => [`build:${k}`, `roots:${k}`]),
      pool: MAJOR_KEYS.flatMap((k) => [`build:${k}`, `roots:${k}`]),
      perRound: 6,
    },
    {
      name: "2 Which key is landing?",
      blurb: "Six ii V Is: the key, major or minor.",
      sheet: ["Am7-D7-Gmaj7", "F♯ø-B7-Em7", "Cm7-F7-B♭maj7", "Bm7-E7-Amaj7", "Eø-A7-Dm7", "Fm7-B♭7-E♭maj7"].map((c) => `land:${c}`),
      pool: landPool,
      perRound: 8,
    },
    {
      name: "3 The guide tones",
      blurb: "The 3rd and the 7th of six chords.",
      sheet: ["Dm7", "G7", "Cmaj7", "Gm7", "C7", "Fmaj7"].map((s) => `guide:${s}`),
      pool: [...new Set(guidePool)],
      perRound: 8,
    },
    {
      name: "4 The minor ii V i",
      blurb: "A, D and G minor: the three chords with their notes.",
      sheet: ["A", "D", "G"].map((k) => `mbuild:${k}`),
      pool: MINOR_KEYS.map((k) => `mbuild:${k}`),
      perRound: 4,
    },
    {
      name: "5 The shells and the ear",
      blurb: "Written here, played in the lesson: the shells in C, F and G, then major or minor by ear.",
      sheet: ["shells:C", "shells:F", "shells:G", "mm:Dm7-G7-Cmaj7", "mm:Bø-E7-Am7", "mm:Gm7-C7-Fmaj7", "mm:Eø-A7-Dm7"],
      pool: [...MAJOR_KEYS.map((k) => `shells:${k}`), ...MAJOR_KEYS.map((k) => `mm:${chainOf(k, false)}`), ...MINOR_KEYS.map((k) => `mm:${chainOf(k, true)}`)],
      perRound: 8,
    },
    {
      name: "X1 Round the circle",
      blurb: "Extra credit: the next six keys after C, each with its ii V I.",
      sheet: ["C", "F", "B♭", "E♭", "A♭", "D♭"].map((k) => `next:${k}`).concat(["F", "B♭", "E♭", "A♭", "D♭", "G♭"].map((k) => `say:${k}`)),
      pool: [...MAJOR_KEYS.map((k) => `next:${k}`), ...MAJOR_KEYS.map((k) => `say:${k}`)],
      perRound: 8,
    },
    {
      name: "X3 The chain, named",
      blurb: "Extra credit: the two landings in the Fly Me to the Moon chain.",
      sheet: ["land:Dm7-G7-Cmaj7:fly", "land:Bø-E7-Am7:fly", "spot:fly:major", "spot:fly:minor"],
    },
    {
      name: "X4 A ii V with no landing",
      blurb: "Extra credit: the ii and V7 that would land in F, B♭, D minor and G minor.",
      sheet: ["F", "B♭", "Dm", "Gm"].map((k) => `iiv:${k}`),
      pool: [...MAJOR_KEYS, ...MINOR_KEYS.map((k) => `${k}m`)].map((k) => `iiv:${k}`),
      perRound: 6,
    },
  ],
  skills: {
    A: [
      ...["G", "F", "D", "B♭", "E♭", "A"].map((k) => `say:${k}`),
      ...["C", "F", "G"].map((k) => `build:${k}`),
      ...["C", "F", "G"].map((k) => `shells:${k}`),
      ...["Dm7-G7-Cmaj7", "Dø-G7-Cm7", "Gm7-C7-Fmaj7"].map((c) => `mm:${c}`),
      ...["Am7-D7-Gmaj7", "Fø-B♭7-E♭m7", "Cm7-F7-B♭maj7", "Gø-C7-Fm7"].map((c) => `land:${c}`),
      ...["A", "D", "C"].map((k) => `mbuild:${k}`),
      "spot:fly:major",
      "spot:sunday:major",
    ],
    B: [
      ...["E", "A♭", "B", "D♭", "F", "G"].map((k) => `say:${k}`),
      ...["G", "C", "F"].map((k) => `build:${k}`),
      ...["F", "G", "C"].map((k) => `shells:${k}`),
      ...["Aø-D7-Gm7", "Em7-A7-Dmaj7", "Bø-E7-Am7"].map((c) => `mm:${c}`),
      ...["Em7-A7-Dmaj7", "Cø-F7-B♭m7", "Bm7-E7-Amaj7", "Dø-G7-Cm7"].map((c) => `land:${c}`),
      ...["D", "C", "A"].map((k) => `mbuild:${k}`),
      "spot:autumn:major",
      "spot:still:minor",
    ],
  },
  atLesson:
    "Skills 2, 3 and 6 are played with the left hand on the roots; here you write the chords and the shells. Skill 4 is heard here as in the lesson. Skill 7 is a song played at the piano, raising a hand at the ii and saying \"land\" at the I; here you find the landing on the song's chart. Exercise 5 and Extra Credit X2 are played in the lesson.",
  item,
};
