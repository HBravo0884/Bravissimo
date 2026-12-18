import { noteName, pc, spellAbove, triad, type Spelled } from "../music/triads";
import type { BookItem, Chapter } from "./model";
import { chordMidis, FORM_NAME, givenNote, majorOf, MINOR_SEMIS, scaleFrom, sp, type MinorForm } from "./common";

/** The Minor Scales (T13), book pages 68 to 74. Answers: Skills Check Key pages 16 and 17. */

const FORMS: MinorForm[] = ["nat", "harm", "mel"];
const minorOf = (root: Spelled, form: MinorForm) => [...scaleFrom(root, MINOR_SEMIS[form]), root];
const raised7 = (root: Spelled) => scaleFrom(root, MINOR_SEMIS.harm)[6];
/** The 5 chord with the raised 7th: major. */
const fiveOf = (root: Spelled) => triad(scaleFrom(root, MINOR_SEMIS.harm)[4], "maj");
const fiveSeven = (root: Spelled) => {
  const five = fiveOf(root);
  return [...five, spellAbove(five[0], 6, 10)];
};
const up = (ns: Spelled[], from = 57) => {
  let last = from - 1;
  return ns.map((n) => {
    let m = from + ((pc(n) - from) % 12 + 12) % 12;
    while (m <= last) m += 12;
    last = m;
    return m;
  });
};
const LABELS8 = ["1", "2", "3", "4", "5", "6", "7", "8"];

function item(id: string): BookItem {
  const [kind, a, b] = id.split(":");
  switch (kind) {
    case "form": {
      // Exercise 1, skills 1, 2 and 5: write a form from its home.
      const root = sp(a);
      const form = b as MinorForm;
      const ns = minorOf(root, form);
      return {
        prompt: `${noteName(root)} ${FORM_NAME[form]} minor${form === "mel" ? ", going up" : ""}: write it.`,
        help: form === "nat" ? "The major's twin: same notes, from the 6th." : form === "harm" ? "The natural minor with the 7th raised." : "The natural minor with the 6th and 7th raised, going up.",
        answer: { kind: "notes", notes: ns, labels: LABELS8 },
        why: (g) => {
          if (g.kind !== "notes" || g.notes.length !== 8) return "";
          const six = pc(g.notes[5]) !== pc(ns[5]);
          const seven = pc(g.notes[6]) !== pc(ns[6]);
          if (six || seven) return "Forms mixed up? Harmonic raises only the 7th; melodic raises the 6th and the 7th, going up.";
          return "Every letter once: the raised note keeps its letter and takes a sharp, or a natural in the flat keys.";
        },
        label: `${noteName(root)} ${FORM_NAME[form]} minor`,
        sound: up(ns),
      };
    }
    case "twin": {
      // Exercise 2 and skill 3.
      const fromMajor = a === "major";
      const root = sp(b);
      const right = fromMajor ? majorOf(root)[5] : spellAbove(root, 2, 3);
      const target = fromMajor ? "minor" : "major";
      return {
        prompt: `${noteName(root)} ${a}: its ${target} twin?`,
        help: fromMajor ? "The twin sits on the major's 6th note." : "From the minor, up a minor 3rd: two keys in between.",
        answer: { kind: "notes", notes: [right] },
        why: (g) => {
          const x = givenNote(g);
          if (x && Math.abs(((pc(x) - pc(right) + 18) % 12) - 6) === 2) return "A whole step off. Count up the major to its 6th, or up from the minor's home with two keys in between.";
          return fromMajor ? `Count up ${noteName(root)} major to its 6th note.` : `Up a minor 3rd from ${noteName(root)}, every other letter.`;
        },
        label: `${noteName(root)} ${a}'s twin`,
        answerText: `${noteName(right)} ${target}`,
      };
    }
    case "r7": {
      const root = sp(a);
      const r = raised7(root);
      return {
        prompt: `${noteName(root)} minor: its raised 7th?`,
        help: "The key just below home.",
        answer: { kind: "notes", notes: [r] },
        why: (g) => {
          const x = givenNote(g);
          if (x && pc(x) === pc(r)) return `Right key, other name: the 7th keeps its letter, ${r.letter}, so it is ${noteName(r)}.`;
          return "The raised 7th is the key just below home.";
        },
        label: `${noteName(root)} minor's raised 7th`,
        sound: [60 + pc(r) - (pc(r) > pc(root) ? 12 : 0), 60 + pc(root)],
      };
    }
    case "five": {
      const root = sp(a);
      const ns = fiveOf(root);
      return {
        prompt: `${noteName(root)} minor: its 5 chord, major. Spell it, root first.`,
        answer: { kind: "notes", notes: ns, labels: ["root", "3", "5"] },
        why: () => `The raised 7th is the chord's middle note: ${noteName(raised7(root))}.`,
        label: `${noteName(root)} minor's 5 chord`,
        sound: chordMidis(ns[0], "maj"),
      };
    }
    case "five7": {
      const root = sp(a);
      const ns = fiveSeven(root);
      return {
        prompt: `${noteName(root)} minor: the 5 chord with its 7th on top.`,
        answer: { kind: "notes", notes: ns, labels: ["root", "3", "5", "7"] },
        why: () => "The major 5 chord, then one more every-other letter on top, a minor 7th above the root.",
        label: `${noteName(ns[0])}7 in ${noteName(root)} minor`,
        sound: up(ns, 52),
      };
    }
    case "which": {
      // Exercise 4: name the form.
      const root = sp(a);
      const form = b as MinorForm;
      const ns = minorOf(root, form);
      return {
        prompt: `${ns.map(noteName).join(" ")}: which form?`,
        help: "Check the 6th first, then the 7th.",
        answer: { kind: "choice", options: ["natural", "harmonic", "melodic"], right: [FORM_NAME[form]], cols: 3 },
        why: () => "Look at the 6th: raised means melodic. If only the 7th is raised, it is harmonic.",
        label: `Which form: ${noteName(root)} ${FORM_NAME[form]}`,
        sound: up(ns),
      };
    }
    case "phryg": {
      // X1: D harmonic minor from its 5th note, A.
      const ns = [...scaleFrom(sp("D"), MINOR_SEMIS.harm).slice(4), ...scaleFrom(sp("D"), MINOR_SEMIS.harm).slice(0, 4), sp("A")];
      return {
        prompt: "D harmonic minor from its 5th note, A: write it.",
        answer: { kind: "notes", notes: ns, labels: LABELS8 },
        why: () => "Keep D harmonic minor's raised 7th, C♯.",
        label: "D harmonic minor from A",
        sound: up(ns),
      };
    }
    case "andal": {
      // X2: i, flat VII, flat VI and the major 5 chord.
      const root = sp(a);
      const nat = scaleFrom(root, MINOR_SEMIS.nat);
      const i = `${noteName(root)}m`;
      const right = [i, noteName(nat[6]), noteName(nat[5]), noteName(nat[4])];
      return {
        prompt: `The loop from Hit the Road Jack in ${noteName(root)} minor: 1, flat 7, flat 6, 5.`,
        help: "One chord a bar.",
        answer: { kind: "seq", tokens: [...right, `${noteName(nat[4])}m`].sort(), right, labels: ["1", "♭7", "♭6", "5"] },
        why: () => "The last chord is major: the 5 chord carries the raised 7th.",
        label: `The loop in ${noteName(root)} minor`,
      };
    }
    case "pull": {
      // Skill 7 and X3: does the 5 chord pull home?
      const root = sp(a);
      const fiveRoot = scaleFrom(root, MINOR_SEMIS.nat)[4];
      const major = b === "maj";
      return {
        prompt: "Listen: home, the 5 chord, home. Does the 5 chord pull home?",
        help: "Play it again as often as you like.",
        show: { play: { chords: [chordMidis(root, "min", 57), chordMidis(fiveRoot, major ? "maj" : "min", 52), chordMidis(root, "min", 57)], stagger: 1 } },
        answer: { kind: "choice", options: ["It pulls: the raised 7th", "No pull: the 7th stays"], right: [major ? "It pulls: the raised 7th" : "No pull: the 7th stays"], cols: 2 },
        why: () => "Listen to the middle chord's middle note: raised, it leans up to home.",
        label: `The pull in ${noteName(root)} minor`,
      };
    }
    case "jazz": {
      // X4: the jazz minor keeps both raised notes coming down.
      const root = sp(a);
      const upNs = minorOf(root, "mel");
      const down = b === "down";
      const ns = down ? [...upNs].reverse() : upNs;
      return {
        prompt: `The jazz minor on ${noteName(root)}, going ${down ? "down" : "up"}.`,
        help: "The melodic minor, with both raised notes kept both ways.",
        answer: { kind: "notes", notes: ns, labels: LABELS8 },
        why: () => "The jazz minor keeps the raised 6th and 7th coming down too.",
        label: `Jazz minor on ${noteName(root)}, ${down ? "down" : "up"}`,
        sound: down ? up(upNs).reverse() : up(upNs),
      };
    }
  }
  throw new Error(`T13: unknown item ${id}`);
}

const HOMES = ["A", "E", "D", "G", "B", "C", "F"];

export const T13: Chapter = {
  id: "t13",
  code: "T13",
  title: "The Minor Scales",
  pages: "book pages 68 to 74",
  steps: [
    {
      name: "1 Three forms, one home",
      blurb: "Natural, harmonic and melodic from E, D and G.",
      sheet: ["E", "D", "G"].flatMap((r) => FORMS.map((f) => `form:${r}:${f}`)),
      pool: HOMES.flatMap((r) => FORMS.map((f) => `form:${r}:${f}`)),
      perRound: 6,
    },
    {
      name: "2 The minor twin",
      blurb: "Four majors to their minors, four minors to their majors.",
      sheet: ["twin:major:G", "twin:major:F", "twin:major:D", "twin:major:B♭", "twin:minor:B", "twin:minor:C", "twin:minor:F♯", "twin:minor:G"],
      pool: [...["C", "G", "D", "A", "E", "F", "B♭", "E♭"].map((k) => `twin:major:${k}`), ...["A", "E", "B", "F♯", "D", "G", "C", "F"].map((k) => `twin:minor:${k}`)],
    },
    {
      name: "3 The raised seventh and the 5 chord",
      blurb: "E, D, G and C minor.",
      sheet: ["E", "D", "G", "C"].flatMap((r) => [`r7:${r}`, `five:${r}`, `five7:${r}`]),
      pool: HOMES.flatMap((r) => [`r7:${r}`, `five:${r}`, `five7:${r}`]),
      perRound: 6,
    },
    {
      name: "4 Which form?",
      blurb: "Six scales: check the 6th, then the 7th.",
      sheet: ["which:D:harm", "which:E:mel", "which:G:nat", "which:B:harm", "which:C:mel", "which:F:nat"],
      pool: HOMES.flatMap((r) => FORMS.map((f) => `which:${r}:${f}`)),
    },
    { name: "X1 The harmonic minor from its fifth note", blurb: "Extra credit: D harmonic minor from A.", sheet: ["phryg:A"], perRound: 1 },
    { name: "X2 The loop in three keys", blurb: "Extra credit: Hit the Road Jack's loop in E and D minor.", sheet: ["andal:E", "andal:D"], pool: ["A", "E", "D", "G", "B", "C"].map((r) => `andal:${r}`), perRound: 3 },
    { name: "X3 When the seventh stays put", blurb: "Extra credit: hear whether the 5 chord pulls.", sheet: ["pull:A:min", "pull:A:maj"], pool: ["A", "E", "D"].flatMap((r) => [`pull:${r}:min`, `pull:${r}:maj`]), perRound: 4 },
    { name: "X4 The jazz minor", blurb: "Extra credit: both raised notes, both ways.", sheet: ["jazz:A:up", "jazz:A:down"], pool: ["A", "E", "D"].flatMap((r) => [`jazz:${r}:up`, `jazz:${r}:down`]), perRound: 2 },
  ],
  skills: {
    A: [
      "form:A:nat", "form:A:harm", "form:A:mel",
      "form:E:nat", "form:E:harm", "form:E:mel", "form:D:nat", "form:D:harm", "form:D:mel",
      "twin:major:G", "twin:major:F", "twin:minor:B", "twin:minor:C",
      "r7:E", "five:E", "r7:D", "five:D", "r7:G", "five:G",
      "pull:A:min", "pull:A:maj", "r7:A",
    ],
    B: [
      "form:A:mel", "form:A:harm", "form:A:nat",
      "form:D:harm", "form:D:mel", "form:D:nat", "form:E:harm", "form:E:mel", "form:E:nat",
      "twin:major:D", "twin:major:B♭", "twin:minor:F♯", "twin:minor:G",
      "r7:C", "five:C", "r7:B", "five:B", "r7:F", "five:F",
      "pull:D:min", "pull:D:maj", "r7:D",
    ],
  },
  atLesson: "Skill 1 also comes down, skills 5 and 6 are played at the piano, each hand, and skill 7 is heard at the piano with the raised note named.",
  item,
};
