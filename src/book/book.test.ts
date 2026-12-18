import { describe, expect, it } from "vitest";
import { BOOK, CHAPTERS, chapterOf } from "./index";
import { check, chapterStages, roundItems, type BookItem, type Chapter, type Given } from "./model";
import { noteName, parseNote, pc } from "../music/triads";
import { seededRng } from "../games/scoring";
import { gameInfo, itemLabel } from "../games/registry";

describe("T11 The Modes, against the key (pages 30 to 34)", () => {
  const ch = chapterOf("book-t11")!;
  const it_ = (id: string) => ch.item(id);
  const KEY: [string, string[], string[], string[], string[]][] = [
    // mode, 1a to 7a (parent, then the scale, per home), b, c, d
    ["ion", ["F major", "F G A B♭ C D E", "D major", "D E F♯ G A B C♯", "B♭ major", "B♭ C D E♭ F G A"], ["C D E F♯ G A B", "C D E F G A B♭", "G A B C♯ D E F♯"],
      ["Yes, Ionian", "No: G Mixolydian", "Yes, Ionian", "No: F Lydian", "Yes, Ionian", "No: A Mixolydian"],
      ["C E G B", "F A C", "G B D", "F A C E", "B♭ D F", "C E G", "G B D F♯", "C E G", "D F♯ A"]],
    ["dor", ["F major", "G A B♭ C D E F", "A major", "B C♯ D E F♯ G♯ A", "E♭ major", "F G A♭ B♭ C D E♭"], ["A B C D E F♯ G", "D E F G A B C", "F G A♭ B♭ C D E♭"],
      ["Yes, Dorian", "No: G Aeolian", "Yes, Dorian", "No: E Phrygian", "Yes, Dorian", "No: D Aeolian"],
      ["D F A C", "G B D", "E G B D", "A C♯ E", "G B♭ D F", "C E G"]],
    ["phr", ["G major", "B C D E F♯ G A", "B♭ major", "D E♭ F G A B♭ C", "D major", "F♯ G A B C♯ D E"], ["E F G A B C D", "A B♭ C D E F G", "C D♭ E♭ F G A♭ B♭"],
      ["Yes, Phrygian", "No: A Aeolian", "Yes, Phrygian", "No: E Dorian", "Yes, Phrygian", "No: B Locrian"],
      ["E G B D", "F A C", "A C E G", "B♭ D F", "D F A C", "E♭ G B♭"]],
    ["lyd", ["G major", "C D E F♯ G A B", "A major", "D E F♯ G♯ A B C♯", "F major", "B♭ C D E F G A"], ["F G A B C D E", "G A B C♯ D E F♯", "E♭ F G A B♭ C D"],
      ["Yes, Lydian", "No: C Ionian", "Yes, Lydian", "No: D Mixolydian", "Yes, Lydian", "No: F Ionian"],
      ["F A C E", "G B D", "G B D F♯", "A C♯ E", "C E G B", "D F♯ A"]],
    ["mix", ["D major", "A B C♯ D E F♯ G", "F major", "C D E F G A B♭", "B♭ major", "F G A B♭ C D E♭"], ["G A B C D E F", "D E F♯ G A B C", "B♭ C D E♭ F G A♭"],
      ["Yes, Mixolydian", "No: D Ionian", "Yes, Mixolydian", "No: G Lydian", "Yes, Mixolydian", "No: C Ionian"],
      ["G B D F", "F A C", "D F♯ A C", "C E G", "C E G B♭", "B♭ D F"]],
    ["aeo", ["F major", "D E F G A B♭ C", "B♭ major", "G A B♭ C D E♭ F", "E♭ major", "C D E♭ F G A♭ B♭"], ["A B C D E F G", "E F♯ G A B C D", "C D E♭ F G A♭ B♭"],
      ["Yes, Aeolian", "No: E Dorian", "Yes, Aeolian", "No: D Phrygian", "Yes, Aeolian", "No: A Dorian"],
      ["A C E G", "F A C", "G B D", "E G B D", "C E G", "D F♯ A", "D F A C", "B♭ D F", "C E G"]],
    ["loc", ["G major", "F♯ G A B C D E", "E♭ major", "D E♭ F G A♭ B♭ C", "B♭ major", "A B♭ C D E♭ F G"], ["E F G A B♭ C D", "B C D E F G A", "C D♭ E♭ F G♭ A♭ B♭"],
      ["Yes, Locrian", "No: E Phrygian", "Yes, Locrian", "No: B Phrygian", "Yes, Locrian", "No: A Aeolian"],
      ["B D F A", "E G♯ B D", "A C E", "E G B♭ D", "A C♯ E G", "D F A", "A C E♭ G", "D F♯ A C", "G B♭ D"]],
  ];
  KEY.forEach(([m, a, b, c, d], n) => {
    it(`chapter ${n + 1}, ${m}: a to d`, () => {
      const sheet = ch.steps[n].sheet;
      expect(sheet.slice(0, 6).map((id) => (id.startsWith("parent:") ? it_(id).answerText : names(it_(id))))).toEqual(a);
      expect(sheet.slice(6, 9).map((id) => names(it_(id)))).toEqual(b);
      expect(sheet.slice(9, 15).map((id) => it_(id).answerText)).toEqual(c);
      expect(sheet.slice(15).map((id) => names(it_(id)))).toEqual(d);
    });
  });
  it("exercises 1 to 4", () => {
    expect(ch.steps[7].sheet.map((id) => (id.startsWith("parent:") ? it_(id).answerText : names(it_(id))))).toEqual([
      "G major", "D E F♯ G A B C", "F major", "G A B♭ C D E F", "F major", "A B♭ C D E F G", "G major", "C D E F♯ G A B",
    ]);
    expect(ch.steps[8].sheet.slice(0, 4).map((id) => names(it_(id)))).toEqual(["D E F♯ G♯ A B C♯", "D E F♯ G A B C", "D E F G A B C", "D E♭ F G A B♭ C"]);
    expect(seqOf(it_("order:bright"))).toBe("Lydian Ionian Mixolydian Dorian Aeolian Phrygian Locrian");
    expect(ch.steps[9].sheet.map((id) => choiceOf(it_(id)))).toEqual(["Mixolydian", "Dorian", "Phrygian", "Lydian", "Aeolian", "Locrian"]);
    expect(ch.steps[10].sheet.map((id) => (id.startsWith("chordmode:") ? choiceOf(it_(id)) : names(it_(id))))).toEqual([
      "Dorian", "B", "Mixolydian", "F", "Phrygian", "F", "Lydian", "B", "Aeolian", "F", "Locrian", "F",
    ]);
  });
  it("X1, X2, X4", () => {
    expect(ch.steps[11].sheet.map((id) => (id.startsWith("parent:") ? it_(id).answerText : names(it_(id))))).toEqual([
      "B♭ major", "E♭ F G A B♭ C D", "E major", "F♯ G♯ A B C♯ D♯ E", "E♭ major", "B♭ C D E♭ F G A♭",
    ]);
    expect(ch.steps[12].sheet.slice(0, 3).map((id) => names(it_(id)))).toEqual(["E F G A B C D", "E F♯ G A B C♯ D", "E F♯ G A B C D"]);
    expect(choiceOf(it_("differ"))).toBe("the 2nd and the 6th");
    expect(["tw:lyd", "tw:dor", "tw:phr"].map((id) => names(it_(id)))).toEqual(["F♯", "E♭", "D♭ E♭ A♭"]);
    expect(choiceOf(it_("twsame"))).toBe("Mixolydian");
  });
  it("skills", () => {
    expect(seqOf(it_("order:deg"))).toBe("Ionian Dorian Phrygian Lydian Mixolydian Aeolian Locrian");
    expect(seqOf(it_("order:degdown"))).toBe("Locrian Aeolian Mixolydian Lydian Phrygian Dorian Ionian");
    expect(seqOf(it_("order:dark"))).toBe("Locrian Phrygian Aeolian Dorian Mixolydian Ionian Lydian");
    expect(["E:phr", "E:dor", "D:lyd", "B:loc", "G:phr", "F:mix"].map((x) => it_(`parent:${x}`).answerText)).toEqual(["C major", "D major", "A major", "C major", "E♭ major", "B♭ major"]);
    expect(["E:dor", "D:lyd", "G:phr", "F:mix"].map((x) => names(it_(`oneoff:${x}`)))).toEqual(["C♯", "G♯", "A♭", "E♭"]);
    const which = (set: string[]) => set.filter((id) => id.startsWith("which:")).map((id) => it_(id).answerText);
    expect(which(ch.skills.A)).toEqual(["D Dorian", "G Lydian", "E Phrygian", "A Mixolydian"]);
    expect(which(ch.skills.B)).toEqual(["C Mixolydian", "F Aeolian", "B Locrian", "B♭ Lydian"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["Lydian", "Mixolydian", "Dorian", "Phrygian"]);
    expect(hear(ch.skills.B)).toEqual(["Phrygian", "Lydian", "Dorian", "Mixolydian"]);
    expect(["dor", "lyd", "loc", "mix", "phr", "aeo"].map((m) => numberOf(it_(`degree:${m}`)))).toEqual([2, 4, 7, 5, 3, 6]);
    expect(["dor", "lyd", "loc", "mix", "phr", "aeo"].map((m) => choiceOf(it_(`itsnote:${m}`)))).toEqual([
      "the raised 6th", "the sharp 4th", "the flat 5th", "the flat 7th", "the flat 2nd", "the flat 6th",
    ]);
    expect(check(it_("isit:G-A-B-C-D-E-F-G:ion"), { kind: "choice", value: "Yes, Ionian" }).why).toContain("F♯");
  });
});

describe("T12 Voice Leading, against the key (page 35)", () => {
  const ch = chapterOf("book-t12")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => choiceOf(it_(id)))).toEqual(["C and E", "F and A", "G and B", "G", "C", "none"]);
    expect(step("2 ").filter((id) => id.startsWith("sit:")).map((id) => names(it_(id)))).toEqual(["G C E", "G B E", "A C E", "F A D", "F A C"]);
    expect(it_("how:G-B-D:Dm").answerText).toBe("G down to F; B down to A; D stays");
    expect(step("3 ").map((id) => it_(id).answerText)).toEqual(["C E G, C E A, C F A, B F G, C E G", "C E G, B D G, C E A, C F A, C E G"]);
    expect(step("4 ").map((id) => (id.startsWith("sit:") ? names(it_(id)) : choiceOf(it_(id))))).toEqual(["C E A", "C and E", "D F A", "none"]);
  });
  it("the pages, X1, X2, X3", () => {
    expect(it_("loop:C").answerText).toBe("C E G, C F A, B F G, C E G");
    expect(it_("how:C-E-G:F").answerText).toBe("C stays; E up to F; G up to A");
    expect(it_("melt:C").answerText).toBe("Dm7 F C; G7 F B; Cmaj7 E B");
    expect(["melt:F", "melt:G"].map((id) => it_(id).answerText)).toEqual(["Gm7 B♭ F; C7 B♭ E; Fmaj7 A E", "Am7 C G; D7 C F♯; Gmaj7 B F♯"]);
    expect(["loop:G", "loop:F"].map((id) => it_(id).answerText)).toEqual(["G B D, G C E, F♯ C D, G B D", "F A C, F B♭ D, E B♭ C, F A C"]);
    expect(it_("top").answerText).toBe("E G C, F A C, F G B, E G C");
  });
  it("skills", () => {
    const share = (set: string[]) => set.filter((id) => id.startsWith("share:")).map((id) => choiceOf(it_(id)));
    expect(share(ch.skills.A)).toEqual(["C and E", "F and A", "G and B", "none"]);
    expect(share(ch.skills.B)).toEqual(["E and G", "G", "F and A", "none"]);
    const sit = (set: string[]) => set.filter((id) => id.startsWith("sit:")).map((id) => names(it_(id)));
    expect(sit(ch.skills.A)).toEqual(["C F A", "B D G", "C E A", "B E G", "D F A"]);
    expect(sit(ch.skills.B)).toEqual(["E G C", "F A D", "G B D", "E A C", "E G B"]);
    const rows = (set: string[]) => set.filter((id) => id.startsWith("row:")).map((id) => it_(id).answerText);
    expect(rows(ch.skills.A)).toEqual(["C E G, C E A, C F A, B F G, C E G", "C E G, B D G, C E A, C F A, C E G"]);
    expect(rows(ch.skills.B)).toEqual(["C E G, C F A, D F A, D G B, E G C", "C E G, B E G, C F A, D G B, E G C"]);
    expect(["melt2:C:1", "melt2:C:2"].map((id) => it_(id).answerText)).toEqual(["F stays, C falls to B", "B stays, F falls to E"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["led", "jump", "led", "led", "jump", "led"]);
    expect(hear(ch.skills.B)).toEqual(["jump", "led", "jump", "jump", "led", "led"]);
  });
  it("no led change in the pools moves a note more than a whole step", () => {
    const ids = ch.steps.flatMap((s) => [...s.sheet, ...(s.pool ?? [])]).filter((id) => id.startsWith("how:"));
    for (const id of ids) expect(seqOf(it_(id)), id).not.toBe("");
  });
});

describe("T15 ii V7 I in Major and Minor, against the key (page 37)", () => {
  const ch = chapterOf("book-t15")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => (id.startsWith("build:") ? it_(id).answerText : names(it_(id))))).toEqual([
      "Gm7 G B♭ D F; C7 C E G B♭; Fmaj7 F A C E", "G C F",
      "Am7 A C E G; D7 D F♯ A C; Gmaj7 G B D F♯", "A D G",
      "Cm7 C E♭ G B♭; F7 F A C E♭; B♭maj7 B♭ D F A", "C F B♭",
      "Fm7 F A♭ C E♭; B♭7 B♭ D F A♭; E♭maj7 E♭ G B♭ D", "F B♭ E♭",
      "Em7 E G B D; A7 A C♯ E G; Dmaj7 D F♯ A C♯", "E A D",
    ]);
    expect(step("2 ").map((id) => choiceOf(it_(id)))).toEqual(["G major", "E minor", "B♭ major", "A major", "D minor", "E♭ major"]);
    expect(step("3 ").map((id) => names(it_(id)))).toEqual(["F C", "B F", "E B", "B♭ F", "E B♭", "A E"]);
    expect(step("4 ").map((id) => it_(id).answerText)).toEqual([
      "Bø B D F A; E7 E G♯ B D; Am7 A C E G", "Eø E G B♭ D; A7 A C♯ E G; Dm7 D F A C", "Aø A C E♭ G; D7 D F♯ A C; Gm7 G B♭ D F",
    ]);
  });
  it("X1, X3, X4", () => {
    expect(["F", "B♭", "E♭", "A♭", "D♭", "G♭"].map((k) => it_(`say:${k}`).answerText)).toEqual([
      "Gm7 C7 Fmaj7", "Cm7 F7 B♭maj7", "Fm7 B♭7 E♭maj7", "B♭m7 E♭7 A♭maj7", "E♭m7 A♭7 D♭maj7", "A♭m7 D♭7 G♭maj7",
    ]);
    expect(["C", "F", "B♭", "E♭", "A♭", "D♭"].map((k) => it_(`next:${k}`).answerText)).toEqual(["F major", "B♭ major", "E♭ major", "A♭ major", "D♭ major", "G♭ major"]);
    expect(step("X3").slice(0, 2).map((id) => choiceOf(it_(id)))).toEqual(["C major", "A minor"]);
    expect(step("X4").map((id) => choiceOf(it_(id)))).toEqual(["Gm7 C7", "Cm7 F7", "Eø A7", "Aø D7"]);
  });
  it("skills", () => {
    const say = (set: string[]) => set.filter((id) => id.startsWith("say:")).map((id) => id.slice(4));
    expect(say(ch.skills.A)).toEqual(["G", "F", "D", "B♭", "E♭", "A"]);
    expect(say(ch.skills.B)).toEqual(["E", "A♭", "B", "D♭", "F", "G"]);
    const mm = (set: string[]) => set.filter((id) => id.startsWith("mm:")).map((id) => choiceOf(it_(id)));
    expect(mm(ch.skills.A)).toEqual(["major", "minor", "major"]);
    expect(mm(ch.skills.B)).toEqual(["minor", "major", "minor"]);
    const land = (set: string[]) => set.filter((id) => id.startsWith("land:")).map((id) => choiceOf(it_(id)));
    expect(land(ch.skills.A)).toEqual(["G major", "E♭ minor", "B♭ major", "F minor"]);
    expect(land(ch.skills.B)).toEqual(["D major", "B♭ minor", "A major", "C minor"]);
    expect(names(it_("shells:C"))).toBe("F C B F E B");
    expect(["A", "D", "G", "C", "E"].map((k) => names(it_(`flat6:${k}`)))).toEqual(["F", "B♭", "E♭", "A♭", "C"]);
    expect(["A", "D", "G", "C", "E"].map((k) => names(it_(`raised7:${k}`)))).toEqual(["G♯", "C♯", "F♯", "B", "D♯"]);
  });
});

describe("T16 Sus Chords, against the key (page 39)", () => {
  const ch = chapterOf("book-t16")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => names(it_(id)))).toEqual([
      "F B♭ C", "F G C", "F B♭ C E♭", "G C D", "G A D", "G C D F", "D G A", "D E A", "D G A C",
      "B♭ E♭ F", "B♭ C F", "B♭ E♭ F A♭", "A D E", "A B E", "A D E G",
    ]);
    expect(step("2 ").map((id) => choiceOf(it_(id)))).toEqual(["Gsus4", "Dsus2", "A7sus4", "Fsus2", "Esus4", "C7sus4"]);
    expect(step("3 ").map((id) => it_(id).answerText?.split(":")[0])).toEqual(["F major", "B♭ major", "C major", "G major", "E♭ major", "A♭ major"]);
    expect(step("4 ").map((id) => it_(id).answerText)).toEqual(["G falls to F♯", "D falls to C♯", "F falls to E", "B♭ falls to A"]);
  });
  it("X1, X3, X4", () => {
    expect(names(it_("phryg:D"))).toBe("C E♭ G");
    expect(step("X3").map((id) => it_(id).answerText)).toEqual(["Asus4", "Csus4", "Esus4"]);
    expect(step("X4").map((id) => choiceOf(it_(id)))).toEqual(["Gm7/C", "Cm7/F"]);
  });
  it("skills", () => {
    const below = (set: string[]) => set.filter((id) => id.startsWith("below:")).map((id) => it_(id).answerText?.split(":")[0]);
    expect(below(ch.skills.A)).toEqual(["F major", "C major", "B♭ major"]);
    expect(below(ch.skills.B)).toEqual(["G major", "E♭ major", "D major"]);
    const res = (set: string[]) => set.filter((id) => id.startsWith("resolve:")).map((id) => it_(id).answerText);
    expect(res(ch.skills.A)).toEqual(["C falls to B", "G falls to F♯", "D falls to C♯"]);
    expect(res(ch.skills.B)).toEqual(["F falls to E", "B♭ falls to A", "A falls to G♯"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["major", "sus4", "sus2", "sus4", "major", "sus2"]);
    expect(hear(ch.skills.B)).toEqual(["sus2", "major", "sus4", "major", "sus4", "sus2"]);
    const stay = (set: string[]) => set.filter((id) => id.startsWith("stay:")).map((id) => choiceOf(it_(id)));
    expect(stay(ch.skills.A)).toEqual(["resolved", "stayed", "resolved"]);
    expect(stay(ch.skills.B)).toEqual(["resolved", "stayed", "resolved"]);
    expect(["F/G", "C9sus4", "B♭/C", "G9sus4"].map((x) => names(it_(`read:${x}`)))).toEqual(["G F A C", "C F G B♭ D", "C B♭ D F", "G C D F A"]);
  });
});

describe("T17 Extensions: 9, 11 and 13, against the key (page 41)", () => {
  const ch = chapterOf("book-t17")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => names(it_(id)))).toEqual([
      "G B♭ D", "F A C E G", "F A C E♭ G D", "A C E", "G B D F♯ A", "G B D F A E", "C E♭ G", "B♭ D F A C", "B♭ D F A♭ C G",
      "E G B", "D F♯ A C♯ E", "D F♯ A C E B", "F A♭ C", "E♭ G B♭ D F", "E♭ G B♭ D♭ F C",
    ]);
    expect(step("2 ").map((id) => names(it_(id)))).toEqual(["C E G B♭ D A", "F A♭ C E♭ G B♭", "G B D F A", "B♭ D F A C", "D F A C E", "E♭ G B♭ D A"]);
    expect(step("3 ").map((id) => choiceOf(it_(id)))).toEqual(["9, ♯11, 13", "9, 13", "9, 11", "9, ♯11, 13", "9, 13", "9, 11"]);
    expect(step("4 ").map((id) => it_(id).answerText)).toEqual(["avoid F, raise it to F♯", "avoid B♭, raise it to B", "avoid C, raise it to C♯", "avoid E♭, raise it to E"]);
  });
  it("X1 to X4", () => {
    expect(it_("rootless:C").answerText).toBe("F A C E, F A B E, E G B D");
    expect(step("X2").map((id) => names(it_(id)))).toEqual(["D F A C E G", "G B D F A E", "F A C E G D", "A C E G B D", "B♭ D F A♭ C G", "E♭ G B♭ D F C"]);
    expect(step("X3").slice(0, 3).map((id) => names(it_(id)))).toEqual(["C E G D", "F A C G", "G B D A"]);
    expect(step("X4").map((id) => choiceOf(it_(id)))).toEqual(["Em7", "Em7♭5", "Gm7", "Em7♭5"]);
    expect(check(it_("over:Cm11"), { kind: "choice", value: "E♭maj7" }).ok).toBe(true);
  });
  it("skills", () => {
    expect(["F", "G", "D", "B♭", "E♭", "A", "E", "A♭"].map((r) => names(it_(`up:${r}`)))).toEqual(["G B♭ D", "A C E", "E G B", "C E♭ G", "F A♭ C", "B D F♯", "F♯ A C♯", "B♭ D♭ F"]);
    const fit = (set: string[]) => set.filter((id) => id.startsWith("fit:")).map((id) => choiceOf(it_(id)));
    expect(fit(ch.skills.A)).toEqual(["9, ♯11, 13", "9, 13", "9, 11", "9 (the 11 is the sus)"]);
    expect(fit(ch.skills.B)).toEqual(["9, 13", "9, 11", "9, ♯11, 13", "11, sometimes 9"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hearnum:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["9th", "13th", "11th", "9th", "11th", "13th"]);
    expect(hear(ch.skills.B)).toEqual(["13th", "9th", "11th", "13th", "9th", "11th"]);
    expect(["drop:C13", "drop:G13"].map((id) => names(it_(id)))).toEqual(["E B♭ D A", "B F A E"]);
    expect(["F13", "Gm11", "C9", "E♭maj9", "Am9"].map((s) => names(it_(`chord:${s}`)))).toEqual(["F A C E♭ G D", "G B♭ D F A C", "C E G B♭ D", "E♭ G B♭ D F", "A C E G B"]);
  });
});

describe("TE3 The Jazz Left Hand, against the key (page 43)", () => {
  const ch = chapterOf("book-te3")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => it_(id).answerText)).toEqual([
      "Gm7 B♭ D F A; C7 B♭ D E A; Fmaj7 A C E G", "Cm7 E♭ G B♭ D; F7 E♭ G A D; B♭maj7 D F A C", "Fm7 A♭ C E♭ G; B♭7 A♭ C D G; E♭maj7 G B♭ D F",
      "Am7 C E G B; D7 C E F♯ B; Gmaj7 B D F♯ A", "Em7 G B D F♯; A7 G B C♯ F♯; Dmaj7 F♯ A C♯ E",
    ]);
    expect(step("2 ").map((id) => it_(id).answerText)).toEqual([
      "Bm7 A C♯ D F♯; E7 G♯ C♯ D F♯; Amaj7 G♯ B C♯ E", "F♯m7 E G♯ A C♯; B7 D♯ G♯ A C♯; Emaj7 D♯ F♯ G♯ B",
      "C♯m7 B D♯ E G♯; F♯7 A♯ D♯ E G♯; Bmaj7 A♯ C♯ D♯ F♯", "G♯m7 F♯ A♯ B D♯; C♯7 E♯ A♯ B D♯; F♯maj7 E♯ G♯ A♯ C♯",
    ]);
    expect(step("3 ").map((id) => it_(id).answerText)).toEqual(["C falls to B", "F falls to E", "G falls to F♯", "B♭ falls to A"]);
    expect(step("4 ").map((id) => names(it_(id)))).toEqual(["C E G B", "C E F♯ B", "G B♭ D F", "A♭ C E♭ G", "A♭ C D G", "B D F♯ A"]);
  });
  it("the pages and X2", () => {
    expect(it_("form:B:C").answerText).toBe("Dm7 C E F A; G7 B E F A; Cmaj7 B D E G");
    expect(it_("form:B:D♭").answerText).toBe("E♭m7 D♭ F G♭ B♭; A♭7 C F G♭ B♭; D♭maj7 C E♭ F A♭");
    expect(it_("minor:C").answerText).toBe("Dø F A♭ C D; G7alt B E♭ F B♭; Cm6 E♭ G A D");
    // The sharp 9 may take either name (key: F double sharp, E sharp, D sharp).
    expect(check(it_("minor:G"), notes("C E♭ G A F♯ B♭ C E♯ B♭ D E A")).ok).toBe(true);
    expect(check(it_("minor:F"), notes("B♭ D♭ F G E A♭ B♭ D♯ A♭ C D G")).ok).toBe(true);
    expect(seqOf(it_("comp"))).toBe("1 and of 2");
  });
  it("skills", () => {
    expect(["Em9", "A13", "A♭maj9", "Cm9", "F13", "Dmaj9"].map((x) => names(it_(`sym:${x}`)))).toEqual(["G B D F♯", "G B C♯ F♯", "C E♭ G B♭", "E♭ G B♭ D", "E♭ G A D", "F♯ A C♯ E"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["maj7", "m7", "7", "m7", "maj7", "7"]);
    expect(hear(ch.skills.B)).toEqual(["7", "maj7", "m7", "7", "m7", "maj7"]);
  });
});

describe("T18 Tritone Substitution, against the key (page 45)", () => {
  const ch = chapterOf("book-t18")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => it_(id).answerText)).toEqual([
      "E B♭; twin G♭7, G♭ B♭ D♭ F♭", "A E♭; twin B7, B D♯ F♯ A", "C♯ G; twin E♭7, E♭ G B♭ D♭",
      "G D♭; twin A7, A C♯ E G", "D♯ A; twin F7, F A C E♭", "F♯ C; twin A♭7, A♭ C E♭ G♭",
    ]);
    expect(step("2 ").map((id) => it_(id).answerText)).toEqual(["G♭7", "B7", "A♭7", "E7", "E♭7", "B♭7"]);
    expect(step("3 ").map((id) => it_(id).answerText)).toEqual(["B and F", "E and B♭", "A and E♭", "D and A♭"]);
    expect(step("4 ").map((id) => it_(id).answerText)).toEqual(["B, B♭, A", "F♯, F, E", "E, E♭, D", "C, B, B♭"]);
  });
  it("X1 to X4", () => {
    expect(step("X1").map((id) => choiceOf(it_(id)))).toEqual(["A♭m7 D♭7", "Em7 A7"]);
    expect(step("X2").map((id) => seqOf(it_(id)))).toEqual([
      "Gm7 G♭7 Fmaj7", "Cm7 B7 B♭maj7", "Fm7 E7 E♭maj7", "B♭m7 A7 A♭maj7", "E♭m7 D7 D♭maj7", "A♭m7 G7 G♭maj7",
    ]);
    expect(choiceOf(it_("other:G♭"))).toBe("the sub of D♭7");
    expect(names(it_("bass:G♭"))).toBe("A♭ G G♭");
    expect(names(it_("lyd:D♭"))).toBe("D♭ E♭ F G A♭ B♭ C♭ D♭");
    expect(names(it_("alt:G"))).toBe("G A♭ B♭ C♭ D♭ E♭ F G");
    // Either spelling passes for the sub (C flat 7 or B7 landing on B flat).
    expect(check(it_("sub:B♭"), notes("C♭")).ok).toBe(true);
    expect(check(it_("bass:B♭"), notes("C C♭ B♭")).ok).toBe(true);
  });
  it("skills", () => {
    const named = (set: string[]) => set.filter((id) => id.startsWith("name:")).map((id) => choiceOf(it_(id)));
    expect(named(ch.skills.A)).toEqual(["G♭7", "B7", "E♭7", "A7"]);
    expect(named(ch.skills.B)).toEqual(["A♭7", "E7", "B♭7", "F7"]);
    const shared = (set: string[]) => set.filter((id) => id.startsWith("share:")).map((id) => it_(id).answerText);
    expect(shared(ch.skills.A)).toEqual(["B and F", "E and B♭", "A and E♭"]);
    expect(shared(ch.skills.B)).toEqual(["D and A♭", "G and D♭", "C and G♭"]);
    expect(["blues:C", "blues:F"].map((id) => choiceOf(it_(id)))).toEqual(["G♭7", "B7"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["plain", "sub", "sub", "plain", "sub", "plain"]);
    expect(hear(ch.skills.B)).toEqual(["sub", "plain", "sub", "plain", "sub", "plain"]);
    const bass = (set: string[]) => set.filter((id) => id.startsWith("bass:")).map((id) => names(it_(id)));
    expect(bass(ch.skills.A)).toEqual(["D D♭ C", "G G♭ F"]);
    expect(bass(ch.skills.B)).toEqual(["A A♭ G", "C B B♭"]);
    expect(it_("swap:C").answerText).toBe("Dm7 F C; D♭7 F C♭; Cmaj7 E B");
  });
});

describe("T19 Altered Dominants, against the key (page 47)", () => {
  const ch = chapterOf("book-t19")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => it_(id).answerText)).toEqual([
      "E B♭; D♭, E♭, A♭; lands on Fm7", "F♯ C; E♭, F, B♭; lands on Gm7", "C♯ G; B♭, C, F; lands on Dm7",
      "A E♭; G♭, A♭, D♭; lands on B♭m7", "G♯ D; F, G, C; lands on Am7",
    ]);
    expect(step("2 ").map((id) => it_(id).answerText)).toEqual(["D♭", "E♭", "G♭", "B", "F", "B♭"].map((x) => `${x} melodic minor`));
    expect(step("3 ").map((id) => it_(id).answerText)).toEqual(["G B F A♭", "C E B♭ D♯", "D F♯ C B♭", "A C♯ E♯ G", "F A E♭ G♭", "E G♯ D F♯♯"]);
    expect(step("4 ").map((id) => it_(id).answerText)).toEqual(["Bø, E7♭9, Am7", "Eø, A7♭9, Dm7", "Aø, D7♭9, Gm7", "Dø, G7♭9, Cm7"]);
    // The double sharp is entered as its key, G.
    expect(check(it_("read:E:s9"), notes("E G♯ D G")).ok).toBe(true);
  });
  it("the pages and X1 to X4", () => {
    expect(["G", "C", "D", "A", "F", "E"].map((r) => names(it_(`table:${r}`)))).toEqual(["A♭ B♭ E♭ C♯", "D♭ E♭ A♭ F♯", "E♭ F B♭ G♯", "B♭ C F D♯", "G♭ A♭ D♭ B", "F G C A♯"]);
    expect(["G", "C", "D", "A"].map((r) => names(it_(`alt:${r}`)))).toEqual(["G A♭ B♭ C♭ D♭ E♭ F G", "C D♭ E♭ F♭ G♭ A♭ B♭ C", "D E♭ F G♭ A♭ B♭ C D", "A B♭ C D♭ E♭ F G A"]);
    expect(step("X1").map((id) => choiceOf(it_(id)))).toEqual(["altered: dark, leaning", "Lydian dominant: bright"]);
    expect(step("X2").map((id) => names(it_(id)))).toEqual(["G♯ D G", "F♯ C F", "E B♭ E♭"]);
    expect(step("X3").map((id) => names(it_(id)))).toEqual([
      "C D♭ E♭ F♭ G♭ A♭ B♭ C", "F G♭ A♭ B♭♭ C♭ D♭ E♭ F", "B♭ B C♯ D E F♯ G♯ B♭", "E♭ E F♯ G A B C♯ E♭", "A♭ A B C D E F♯ A♭", "D♭ D E F G A B D♭",
    ]);
    expect(check(it_("alt:F"), notes("F G♭ A♭ A C♭ D♭ E♭ F")).ok).toBe(true);
  });
  it("skills", () => {
    const parent = (set: string[]) => set.filter((id) => id.startsWith("parent:")).map((id) => names(it_(id)));
    expect(parent(ch.skills.A)).toEqual(["D♭", "G♭", "B", "B♭"]);
    expect(parent(ch.skills.B)).toEqual(["E♭", "F", "A♭", "E"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["plain", "altered", "plain", "altered", "altered", "plain"]);
    expect(hear(ch.skills.B)).toEqual(["altered", "plain", "altered", "plain", "altered", "altered"]);
    const nine = (set: string[]) => set.filter((id) => id.startsWith("nine:")).map((id) => choiceOf(it_(id)));
    expect(nine(ch.skills.A)).toEqual(["flat 9", "9", "sharp 9", "9", "flat 9", "sharp 9"]);
    expect(nine(ch.skills.B)).toEqual(["sharp 9", "9", "flat 9", "flat 9", "9", "sharp 9"]);
    const minor = (set: string[]) => set.filter((id) => id.startsWith("minor:")).map((id) => it_(id).answerText);
    expect(minor(ch.skills.A)).toEqual(["Bø, E7♭9, Am7", "Eø, A7♭9, Dm7", "Aø, D7♭9, Gm7"]);
    expect(minor(ch.skills.B)).toEqual(["Eø, A7♭9, Dm7", "Dø, G7♭9, Cm7", "Bø, E7♭9, Am7"]);
  });
});

describe("T20 Turnarounds, Intros and Endings, against the key (page 49)", () => {
  const ch = chapterOf("book-t20")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => (id.startsWith("say:") ? seqOf(it_(id)) : names(it_(id))))).toEqual([
      "Fmaj7 Dm7 Gm7 C7", "F D G C", "Gmaj7 Em7 Am7 D7", "G E A D", "B♭maj7 Gm7 Cm7 F7", "B♭ G C F",
      "E♭maj7 Cm7 Fm7 B♭7", "E♭ C F B♭", "Dmaj7 Bm7 Em7 A7", "D B E A",
    ]);
    expect(step("2 ").map((id) => it_(id).answerText)).toEqual(["C A7 D7 G7", "F D7 G7 C7", "G E7 A7 D7"]);
    expect(step("3 ").map((id) => it_(id).answerText)).toEqual(["F A♭7 Gm7 G♭7", "B♭ D♭7 Cm7 B7", "G B♭7 Am7 A♭7"]);
    expect(step("4 ").map((id) => choiceOf(it_(id)))).toEqual(["ragtime", "iii vi ii V", "tritone twins", "Tadd Dameron", "standard", "1 6 4 5"]);
    expect(step("4 ").map((id) => it_(id).prompt.split(":")[0])).toEqual([
      "Cmaj7  A7  D7  G7", "Em7  Am7  Dm7  G7", "C  E♭7  Dm7  D♭7", "Cmaj7  E♭maj7  A♭maj7  D♭maj7", "Cmaj7  Am7  Dm7  G7", "C  Am  F  G",
    ]);
  });
  it("the pages and X1 to X4", () => {
    expect(it_("shells:C").answerText).toBe("Cmaj7 E B; Am7 C G; Dm7 F C; G7 B F");
    expect(names(it_("land9:C:69"))).toBe("C E G A D");
    expect(names(it_("land9:C:maj9"))).toBe("C E G B D");
    expect(step("X1").map((id) => id.slice(4))).toEqual(["C", "F", "B♭", "E♭", "A♭", "D♭", "G♭", "B", "E", "A", "D", "G"]);
    expect(step("X2").map((id) => seqOf(it_(id)))).toEqual(["Fmaj7 A♭maj7 D♭maj7 G♭maj7", "Gmaj7 B♭maj7 E♭maj7 A♭maj7"]);
    expect(step("X3").map((id) => seqOf(it_(id)))).toEqual(["C7 A7 Dm7 G7", "C7 E♭7 Dm7 D♭7"]);
    expect(names(it_("bent:C"))).toBe("B♭ A♯");
    expect(check(it_("bent:C"), notes("B♭ B♭")).ok).toBe(true);
  });
  it("skills", () => {
    const say = (set: string[]) => set.filter((id) => id.startsWith("say:") && !id.endsWith(":rc")).map((id) => id.slice(4));
    expect(say(ch.skills.A)).toEqual(["F", "G", "B♭", "D"]);
    expect(say(ch.skills.B)).toEqual(["E♭", "A", "E", "A♭"]);
    expect(["dress:C:rag", "dress:C:twin", "dress:F:rag", "dress:F:twin"].map((id) => seqOf(it_(id)))).toEqual(["C A7 D7 G7", "C E♭7 Dm7 D♭7", "F D7 G7 C7", "F A♭7 Gm7 G♭7"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hearshape:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["standard", "ragtime", "tritone twins", "Tadd Dameron"]);
    expect(hear(ch.skills.B)).toEqual(["iii vi ii V", "1 6 4 5", "ragtime", "standard"]);
    expect(["bridge:B♭", "bridge:F"].map((id) => seqOf(it_(id)))).toEqual(["D7 G7 C7 F7", "A7 D7 G7 C7"]);
  });
});

describe("T21 The Melodic Minor Modes, against the key (page 51)", () => {
  const ch = chapterOf("book-t21")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => (id.startsWith("mm:") ? names(it_(id)) : it_(id).answerText))).toEqual([
      "F G A♭ B♭ C D E F", "B♭ Lydian dominant, E altered", "G A B♭ C D E F♯ G", "C Lydian dominant, F♯ altered",
      "D E F G A B C♯ D", "G Lydian dominant, C♯ altered", "B♭ C D♭ E♭ F G A B♭", "E♭ Lydian dominant, A altered",
      "E♭ F G♭ A♭ B♭ C D E♭", "A♭ Lydian dominant, D altered",
    ]);
    expect(step("2 ").map((id) => it_(id).answerText)).toEqual(["D", "C", "F", "G", "G", "G"].map((x) => `${x} melodic minor`));
    expect(step("3 ").map((id) => it_(id).answerText)).toEqual(["D, F, A", "G, B♭, D", "C, E♭, G", "F, A♭, C"].map((x) => `${x} melodic minor`));
    expect(step("4 ").map((id) => choiceOf(it_(id)))).toEqual(["4", "6", "7", "1", "4", "6"]);
  });
  it("the pages and X1 to X4", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((k) => names(item7(k)))).toEqual([
      "C D E♭ F G A B C", "D E♭ F G A B C D", "E♭ F G A B C D E♭", "F G A B C D E♭ F", "G A B C D E♭ F G", "A B C D E♭ F G A", "B C D E♭ F G A B",
    ]);
    expect(["ichord:C:maj7", "ichord:C:6"].map((id) => names(it_(id)))).toEqual(["C E♭ G B", "C E♭ G A"]);
    expect(step("X1").map((id) => names(it_(id)))).toEqual(["E♭ F G A B C D E♭", "B"]);
    expect(step("X2").map((id) => names(it_(id)))).toEqual(["D E♭ F G A B C D", "E♭"]);
    expect(step("X3").map((id) => it_(id).answerText)).toEqual(["D♭", "G♭", "B", "E", "E♭", "B♭"].map((x) => `${x} melodic minor`));
    expect(check(it_("parent:C:7"), notes("C♯")).ok).toBe(true);
    expect(step("X4").map((id) => it_(id).answerText)).toEqual(["G, B♭, D", "C, E♭, G", "B♭, D♭, F", "A, C, E"].map((x) => `${x} melodic minor`));
  });
  it("skills", () => {
    const mm = (set: string[]) => set.filter((id) => id.startsWith("mm:")).map((id) => id.slice(3));
    expect(mm(ch.skills.A)).toEqual(["F", "G", "D", "B♭"]);
    expect(mm(ch.skills.B)).toEqual(["E♭", "A", "E", "C"]);
    const modes = (set: string[]) => set.filter((id) => id.startsWith("mode:")).map((id) => it_(id).label);
    expect(modes(ch.skills.A)).toEqual(["F Lydian dominant", "A Locrian ♯2", "B Altered"]);
    expect(modes(ch.skills.B)).toEqual(["C Lydian dominant", "E Locrian ♯2", "F♯ Altered"]);
    const parent = (set: string[]) => set.filter((id) => id.startsWith("parent:")).map((id) => it_(id).answerText?.split(" ")[0]);
    expect(parent(ch.skills.A)).toEqual(["D", "C", "F", "G"]);
    expect(parent(ch.skills.B)).toEqual(["F", "C", "C", "B"]);
    const iivi = (set: string[]) => set.filter((id) => id.startsWith("iivi:")).map((id) => it_(id).answerText);
    expect(iivi(ch.skills.A)).toEqual(["F, A♭, C melodic minor", "D, F, A melodic minor"]);
    expect(iivi(ch.skills.B)).toEqual(["G, B♭, D melodic minor", "C, E♭, G melodic minor"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["major", "Dorian", "melodic minor", "Dorian", "melodic minor", "major"]);
    expect(hear(ch.skills.B)).toEqual(["melodic minor", "major", "major", "Dorian", "melodic minor", "Dorian"]);
    const which = (set: string[]) => set.filter((id) => id.startsWith("which:")).map((id) => choiceOf(it_(id)));
    expect(which(ch.skills.A)).toEqual(["4", "6", "7", "1"]);
    expect(which(ch.skills.B)).toEqual(["4", "6", "7", "1"]);
  });
  const item7 = (k: number) => it_(`mode:C:${k}`);
});

describe("T22 Diminished and Whole-Tone Scales, against the key (page 53)", () => {
  const ch = chapterOf("book-t22")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => names(it_(id)))).toEqual([
      "D E G♭ A♭ B♭ C", "D E♭ F G♭ A♭ A B C", "D E F G A♭ B♭ B D♭",
      "E♭ F G A B D♭", "E♭ E G♭ G A B♭ C D♭", "E♭ F G♭ A♭ A B C D",
      "G A B D♭ E♭ F", "G A♭ B♭ B D♭ D E F", "G A B♭ C D♭ E♭ E G♭",
      "A B D♭ E♭ F G", "A B♭ C D♭ E♭ E G♭ G", "A B C D E♭ F G♭ A♭",
      "B♭ C D E G♭ A♭", "B♭ B D♭ D E F G A♭", "B♭ C D♭ E♭ E G♭ G A",
    ]);
    expect(step("2 ").map((id) => choiceOf(it_(id)))).toEqual(["half-whole", "whole tone", "whole-half", "whole tone", "half-whole", "whole-half"]);
    expect(step("3 ").map((id) => it_(id).answerText)).toEqual(["Edim7, E G B♭ D♭", "F♯dim7, F♯ A C E♭", "G♯dim7, G♯ B D F", "C♯dim7, C♯ E G B♭"]);
    expect(step("4 ").map((id) => choiceOf(it_(id)))).toEqual(["half-whole", "half-whole", "whole-half", "whole-half"]);
  });
  it("the pages and X1 to X4", () => {
    expect(["scale:C:wt", "scale:C:hw", "scale:C:wh"].map((id) => names(it_(id)))).toEqual(["C D E F♯ G♯ B♭", "C D♭ D♯ E F♯ G A B♭", "C D E♭ F G♭ A♭ A B"]);
    expect(step("X1").map((id) => it_(id).answerText)).toEqual(["D F♯ B♭", "D♭ F A and E♭ G B"]);
    expect(it_("dimpair:D:hw").answerText).toBe("Ddim7 (D F A♭ B) and E♭dim7 (E♭ G♭ A C)");
    expect(names(it_("dimpair:D:hw"))).toBe("D F A♭ B E♭ G♭ A C");
    expect(step("X3").map((id) => names(it_(id)))).toEqual(["B♭ C♭ D F", "D♭ D F A♭", "E F A♭ B"]);
    expect(check(it_("move:G:1"), notes("B♭ B D F")).ok).toBe(true);
    expect(check(it_("move:G:1"), notes("A B C♯ E")).ok).toBe(false);
    expect(step("X4").map((id) => names(it_(id)))).toEqual(["G A♭ B♭ B D♭ D E F", "G A B D♭ E♭ F"]);
  });
  it("skills", () => {
    const fits = (set: string[]) => set.filter((id) => id.startsWith("fits:")).map((id) => choiceOf(it_(id)));
    expect(fits(ch.skills.A)).toEqual(["half-whole", "whole tone", "whole-half", "whole tone", "half-whole", "whole-half"]);
    expect(fits(ch.skills.B)).toEqual(["whole tone", "half-whole", "whole-half", "whole tone", "half-whole", "whole-half"]);
    const inside = (set: string[]) => set.filter((id) => id.startsWith("inside:")).map((id) => it_(id).answerText?.split(",")[0]);
    expect(inside(ch.skills.A)).toEqual(["Edim7", "F♯dim7", "G♯dim7", "C♯dim7"]);
    expect(inside(ch.skills.B)).toEqual(["Bdim7", "Adim7", "Ddim7", "D♯dim7"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["major", "whole tone", "chromatic", "whole tone", "major", "chromatic"]);
    expect(hear(ch.skills.B)).toEqual(["whole tone", "chromatic", "major", "major", "whole tone", "chromatic"]);
    const chord = (set: string[]) => set.filter((id) => id.startsWith("chord:")).map((id) => choiceOf(it_(id)));
    expect(chord(ch.skills.A)).toEqual(["augmented", "dim7", "7", "dim7", "augmented", "7"]);
    expect(chord(ch.skills.B)).toEqual(["dim7", "7", "augmented", "7", "dim7", "augmented"]);
    expect(ch.skills.B.filter((id) => id.startsWith("move:")).map((id) => names(it_(id)))).toEqual(["E♭ E G B♭", "G♭ G B♭ D♭"]);
  });
});

describe("T23 Fourth Chords and So What Chords, against the key (page 55)", () => {
  const ch = chapterOf("book-t23")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => it_(id).answerText)).toEqual([
      "E A D", "E A D G B", "Em7 with the 11th", "G C F", "G C F B♭ D", "Gm7 with the 11th", "A D G", "A D G C E", "Am7 with the 11th",
      "C F B♭", "C F B♭ E♭ G", "Cm7 with the 11th", "F B♭ E♭", "F B♭ E♭ A♭ C", "Fm7 with the 11th",
    ]);
    expect(step("2 ").map((id) => choiceOf(it_(id)))).toEqual(["perfect", "perfect", "tritone", "perfect", "perfect", "perfect"]);
    // The key reads E A D G B over A as "A7sus4 with 9 and 13"; the stack holds no F sharp, so the game names it A9sus4.
    expect(step("3 ").map((id) => choiceOf(it_(id)))).toEqual(["A9sus4", "Cmaj13", "Fmaj13♯11", "G6/9 with no 7th"]);
    expect(step("4 ").map((id) => names(it_(id)))).toEqual([
      "E A D", "F♯ B E", "G C♯ F♯", "G C F", "A D G", "B♭ E A", "A D G", "B E A", "C F♯ B", "C F B♭", "D G C", "E♭ A D",
    ]);
  });
  it("the pages and X1 to X4", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((k) => names(it_(`stairs:D:${k}`)))).toEqual(["D G C", "E A D", "F B E", "G C F", "A D G", "B E A", "C F B"]);
    expect(step("X1").slice(0, 7).map((id) => names(it_(id)))).toEqual(["C F B♭ E♭", "D G C F", "E♭ A D G", "F B♭ E♭ A", "G C F B♭", "A D G C", "B♭ E♭ A D"]);
    expect(names(it_("x1tri:C"))).toBe("E♭ F B♭");
    expect(step("X2").map((id) => names(it_(id)))).toEqual(["C F B♭", "F B♭ E♭", "G C F"]);
    expect(choiceOf(it_("sus:G"))).toBe("G7sus4");
    expect(choiceOf(it_("res:G"))).toBe("C down to B");
    expect(seqOf(it_("form:D"))).toBe("D Dorian D Dorian E♭ Dorian D Dorian");
    expect(names(it_("sowhat:E♭"))).toBe("E♭ A♭ D♭ G♭ B♭");
  });
  it("skills", () => {
    const built = (set: string[]) => set.filter((id) => id.startsWith("fourths:")).map((id) => id.slice(8));
    expect(built(ch.skills.A)).toEqual(["E", "G", "A", "C"]);
    expect(built(ch.skills.B)).toEqual(["F", "B♭", "D", "B"]);
    const stairs = (set: string[], r: string) => set.filter((id) => id.startsWith(`stairs:${r}:`)).map((id) => names(it_(id)));
    expect(stairs(ch.skills.A, "D")).toHaveLength(7);
    expect(stairs(ch.skills.B, "G")).toEqual(["G C F", "A D G", "B♭ E A", "C F B♭", "D G C", "E A D", "F B♭ E"]);
    expect(stairs(ch.skills.A, "E♭")).toEqual(["E♭ A♭ D♭", "F B♭ E♭", "G♭ C F"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    const P4 = "perfect 4th", P5 = "perfect 5th", M3 = "major 3rd";
    expect(hear(ch.skills.A)).toEqual([P4, M3, P5, P4, P5, M3]);
    expect(hear(ch.skills.B)).toEqual([M3, P5, P4, P5, M3, P4]);
    const pt = (set: string[]) => set.filter((id) => id.startsWith("pt:")).map((id) => choiceOf(it_(id)));
    expect(pt(ch.skills.A)).toEqual(["perfect", "tritone", "perfect", "perfect", "tritone", "perfect"]);
    expect(pt(ch.skills.B)).toEqual(["perfect", "perfect", "tritone", "perfect", "perfect", "perfect"]);
    const bass = (set: string[]) => set.filter((id) => id.startsWith("bass:")).map((id) => choiceOf(it_(id)).replace(/[^A-G♯♭].*$/, ""));
    expect(bass(ch.skills.A)).toEqual(["E", "C", "F", "A"]);
    expect(bass(ch.skills.B)).toEqual(["C", "A", "E", "G"]);
  });
});

describe("T24 Upper Structures, against the key (page 57)", () => {
  const ch = chapterOf("book-t24")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => names(it_(id)))).toEqual([
      "B F", "A C♯ E", "E♭ G B♭", "E G♯ B", "C♯ E G♯",
      "A E♭", "G B D", "D♭ F A♭", "D F♯ A", "B D F♯",
      "D A♭", "C E G", "G♭ B♭ D♭", "G B D", "E G B",
      "F♯ C", "E G♯ B", "B♭ D F", "B D♯ F♯", "G♯ B D♯",
      "G D♭", "F A C", "C♭ E♭ G♭", "C E G", "A C E",
    ]);
    expect(step("2 ").map((id) => choiceOf(it_(id)))).toEqual(["II", "♭VI", "II", "♭VI", "VI", "♯IV minor"]);
    expect(step("3 ").map((id) => it_(id).answerText)).toEqual([
      "D major over E B♭", "E♭ major over B F", "D major over A E♭", "G♯ minor over F♯ C", "C major over D A♭", "F major over C♯ G",
    ]);
    expect(step("4 ").map((id) => it_(id).answerText)).toEqual(["C", "G", "F", "D"].map((d) => `9, ♯11, 13: ${d}13♯11`));
  });
  it("the pages and X1 to X4", () => {
    expect(["II", "bVI", "VI", "IVm"].map((k) => it_(`brings:C:${k}`).answerText)).toEqual([
      "9, ♯11, 13: C13♯11", "♭13, 1, ♯9: C7♯9♭13", "13, ♭9, 3: C13♭9", "♯11, 13, ♭9: C13♭9♯11",
    ]);
    expect(step("X1").map((id) => names(it_(id)))).toEqual([
      "D F♯ A E B♭", "G B D A E♭", "C E G D A♭", "F A C G D♭", "B♭ D F C G♭", "E♭ G B♭ F C♭",
    ]);
    expect(step("X2").map((id) => it_(id).answerText)).toEqual(["F♯ major over C♯ G", "G major over A E♭"]);
    expect(["brings:C:bIII", "brings:C:bV"].map((id) => it_(id).answerText)).toEqual(["♯9, 5, ♭7: C7♯9", "♯11, ♭7, ♭9: C7♭9♯11"]);
    expect(step("X4").map((id) => choiceOf(it_(id)))).toEqual(["♭VI", "II"]);
  });
  it("skills", () => {
    const doms = (set: string[]) => [...new Set(set.filter((id) => id.startsWith("us:")).map((id) => id.split(":")[1]))];
    expect(doms(ch.skills.A)).toEqual(["G", "F", "D"]);
    expect(doms(ch.skills.B)).toEqual(["B♭", "E♭", "A"]);
    const named = (set: string[]) => set.filter((id) => id.startsWith("name:")).map((id) => choiceOf(it_(id)));
    expect(named(ch.skills.A)).toEqual(["II", "VI", "♭VI", "♯IV minor"]);
    // The key lists set B as E flat, B, E major and C sharp minor over B F; II of G7 is A major, so the game plays A major.
    expect(named(ch.skills.B)).toEqual(["♭VI", "II", "VI", "♯IV minor"]);
    const sym = (set: string[]) => set.filter((id) => id.startsWith("sym:")).map((id) => it_(id).answerText);
    expect(sym(ch.skills.A)).toEqual(["D major over E B♭", "E♭ major over B F", "D major over A E♭", "G♯ minor over F♯ C"]);
    expect(sym(ch.skills.B)).toEqual(["C major over D A♭", "F major over C♯ G", "C major over G D♭", "C♯ minor over B F"]);
    const tri = (set: string[]) => set.filter((id) => id.startsWith("tri:")).map((id) => choiceOf(it_(id)));
    expect(tri(ch.skills.A)).toEqual(["major", "minor", "diminished", "augmented", "minor", "major"]);
    expect(tri(ch.skills.B)).toEqual(["augmented", "major", "minor", "diminished", "major", "minor"]);
    const inv = (set: string[]) => set.filter((id) => id.startsWith("inv:")).map((id) => names(it_(id)));
    expect(inv(ch.skills.A)).toEqual(["D F♯ A", "F♯ A D", "A D F♯"]);
    expect(inv(ch.skills.B)).toEqual(["G B D", "B D G", "D G B"]);
  });
});

describe("T25 Four-Note Scales, against the key (page 59)", () => {
  const ch = chapterOf("book-t25")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => (id.startsWith("m6:") ? names(it_(id)) : it_(id).answerText))).toEqual([
      "C E♭ G A", "Aø", "B7alt", "D F A B", "Bø", "D♭7alt", "F A♭ C D", "Dø", "E7alt", "A C E F♯", "G♭ø", "A♭7alt", "E♭ G♭ B♭ C", "Cø", "D7alt",
    ]);
    expect(step("2 ").map((id) => it_(id).answerText)).toEqual(["A♭m6", "D♭m6", "Dm6", "E♭m6", "B♭m6", "Fm6"]);
    expect(step("3 ").map((id) => it_(id).answerText)).toEqual(["Dm6, Fm6, Am6", "Cm6, E♭m6, Gm6", "Fm6, A♭m6, Cm6", "Am6, Cm6, Em6"]);
    expect(step("4 ").map((id) => it_(id).answerText)).toEqual(["Eø, E G B♭ D", "Aø, A C E♭ G", "Dø, D F A♭ C", "Bø, B D F A"]);
    expect(check(it_("serves:A:hd"), notes("F♯")).ok).toBe(true);
  });
  it("the pages and X1 to X4", () => {
    expect(names(it_("m6:G"))).toBe("G B♭ D E");
    expect(step("X1").map((id) => it_(id).answerText)).toEqual(["Gm6", "B♭m6", "Fm6", "A♭m6", "E♭m6", "F♯m6"]);
    expect(seqOf(it_("snake:up"))).toBe("up down up down up down");
    expect(step("X3").map((id) => names(it_(id)))).toEqual(["F A C D", "G B D E", "C E G A"]);
    expect(choiceOf(it_("out:D:0"))).toBe("E♭");
    expect(["key3:D", "key3:F", "key3:E"].map((id) => it_(id).answerText)).toEqual(["Gm6, B♭m6, Dm6", "B♭m6, D♭m6, Fm6", "Am6, Cm6, Em6"]);
  });
  it("skills", () => {
    const m6s = (set: string[]) => set.filter((id) => id.startsWith("m6:")).map((id) => id.split(":")[1]);
    expect(m6s(ch.skills.A)).toEqual(["C", "D", "F", "A", "G", "B♭", "D"]);
    expect(m6s(ch.skills.B)).toEqual(["E♭", "G", "B♭", "E", "C", "E♭", "G"]);
    const which = (set: string[]) => set.filter((id) => id.startsWith("which:")).map((id) => it_(id).answerText);
    expect(which(ch.skills.A)).toEqual(["A♭m6", "D♭m6", "Dm6", "E♭m6", "B♭m6", "Fm6"]);
    expect(which(ch.skills.B)).toEqual(["Cm6", "A♭m6", "Gm6", "Bm6", "Fm6", "B♭m6"]);
    const turn = (set: string[]) => set.filter((id) => id.startsWith("turn:")).map((id) => it_(id).answerText?.split(",")[0]);
    expect(turn(ch.skills.A)).toEqual(["Eø", "Aø", "Dø", "Bø"]);
    expect(turn(ch.skills.B)).toEqual(["F♯ø", "C♯ø", "Gø", "Cø"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    const [m7, hd, mM7] = ["m7", "half-diminished", "m(maj7)"];
    expect(hear(ch.skills.A)).toEqual([m7, hd, mM7, m7, hd, mM7]);
    expect(hear(ch.skills.B)).toEqual([hd, mM7, m7, mM7, m7, hd]);
    expect(["key3:D", "tune:G:autumn", "key3:G", "tune:A:flyme"].map((id) => it_(id).answerText)).toEqual([
      "Gm6, B♭m6, Dm6", "Cm6, E♭m6, Gm6", "Cm6, E♭m6, Gm6", "Dm6, Fm6, Am6",
    ]);
  });
});

describe("T26 Block Chords, against the key (page 61)", () => {
  const ch = chapterOf("book-t26")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").filter((id) => id.startsWith("rung:")).map((id) => it_(id).answerText)).toEqual([
      "Ddim7, F A♭ B D", "Ddim7, A♭ B D F", "C6, A C E G", "Ddim7, B D F A♭", "Ddim7, D F A♭ B",
    ]);
    expect(step("1 ").filter((id) => id.startsWith("which:")).map((id) => choiceOf(it_(id)))).toEqual(["Ddim7", "Ddim7", "C6", "Ddim7", "Ddim7"]);
    expect(step("2 ").map((id) => it_(id).answerText)).toEqual([
      "F6 F A C D; Gdim7 G B♭ D♭ E", "G6 G B D E; Adim7 A C E♭ G♭", "B♭6 B♭ D F G; Cdim7 C E♭ G♭ A", "D6 D F♯ A B; Edim7 E G B♭ D♭",
    ]);
    expect(step("3 ").filter((id) => id.startsWith("rung:")).map((id) => it_(id).answerText)).toEqual([
      "Ddim7, F A♭ B D", "Ddim7, A♭ B D F", "Ddim7, B D F A♭", "Ddim7, D F A♭ B",
    ]);
    expect(step("4 ").map((id) => choiceOf(it_(id)))).toEqual(["the C ladder", "the D minor ladder", "the F ladder", "the G minor ladder"]);
  });
  it("the pages and X1 to X4", () => {
    expect(["C", "D", "E", "F", "G", "A♭", "A", "B"].map((m) => names(it_(`rung:C:maj:${m}`)))).toEqual([
      "E G A C", "F A♭ B D", "G A C E", "A♭ B D F", "A C E G", "B D F A♭", "C E G A", "D F A♭ B",
    ]);
    expect(["C", "E♭", "G", "A"].map((m) => names(it_(`rung:C:min:${m}`)))).toEqual(["E♭ G A C", "G A C E♭", "A C E♭ G", "C E♭ G A"]);
    expect(names(it_("rung:G:maj:F♯"))).toBe("A C E♭ F♯");
    expect(it_("shapes:F").answerText).toBe("F6 F A C D; Gdim7 G B♭ D♭ E");
    expect(step("X2").map((id) => it_(id).answerText?.split(";")[0])).toEqual(["F6 F A C D", "B♭6 B♭ D F G", "E♭6 E♭ G B♭ C", "G6 G B D E", "D6 D F♯ A B", "A6 A C♯ E F♯"]);
    expect(step("X3").map((id) => choiceOf(it_(id)))).toEqual(["the C minor ladder", "the G minor ladder", "a shell, no ladder"]);
    expect(it_("drop:C:maj:C").answerText).toBe("A below, E G C above");
  });
  it("skills", () => {
    const shapes = (set: string[]) => set.filter((id) => id.startsWith("shapes:")).map((id) => (it_(id).answerText ?? "").split("; ").map((x) => x.split(" ")[0]).join("; "));
    expect(shapes(ch.skills.A)).toEqual(["F6; Gdim7", "G6; Adim7", "B♭6; Cdim7", "D6; Edim7"]);
    expect(shapes(ch.skills.B)).toEqual(["E♭6; Fdim7", "A6; Bdim7", "E6; F♯dim7", "A♭6; B♭dim7"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["maj7", "dim7", "m7", "dim7", "maj7", "m7"]);
    expect(hear(ch.skills.B)).toEqual(["m7", "maj7", "dim7", "m7", "dim7", "maj7"]);
    const minors = (set: string[]) => [...new Set(set.filter((id) => id.startsWith("rung:") && id.includes(":min:")).map((id) => id.split(":")[1]))];
    expect(minors(ch.skills.A)).toEqual(["C", "F"]);
    expect(minors(ch.skills.B)).toEqual(["D", "G"]);
    expect(ch.skills.B.filter((id) => id.startsWith("rung:C:maj:")).map((id) => id.split(":")[3])).toEqual(["B", "A", "A♭", "G", "F", "E", "D", "C"]);
  });
});

describe("T27 Salsa and Latin Jazz, against the key (page 63)", () => {
  const ch = chapterOf("book-t27")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => seqOf(it_(id)))).toEqual(["1 and of 2 4 2 3", "2 3 1 and of 2 4"]);
    expect(step("2 ").filter((id) => id.startsWith("loop:")).map((id) => it_(id).answerText)).toEqual([
      "Fm, E♭, D♭, C7", "Dm, C, B♭, A7", "Gm, F, E♭, D7", "Am, G, F, E7",
    ]);
    expect(step("3 ").filter((id) => id.startsWith("notes:")).map((id) => names(it_(id)))).toEqual(["B♭ D F", "A♭ C E♭", "G B D F"]);
    expect(names(it_("pattern:Cm"))).toBe("C E♭ G C E♭ G C E♭");
    expect(step("4 ").map((id) => choiceOf(it_(id)))).toEqual(["yes", "no", "yes", "yes", "no", "yes"]);
  });
  it("the pages and X1 to X4", () => {
    expect(it_("loop:C").answerText).toBe("Cm, B♭, A♭, G7");
    expect(step("X1").slice(0, 2).map((id) => seqOf(it_(id)))).toEqual(["1 and of 2 and of 4 2 3", "2 3 1 and of 2 and of 4"]);
    expect(step("X2").map((id) => names(it_(id)))).toEqual(["E♭", "D", "C", "B"]);
    expect(choiceOf(it_("early:x3"))).toBe("on the and of 4");
    expect(choiceOf(it_("song:bluebossa"))).toBe("bossa nova");
  });
  it("skills", () => {
    const loops = (set: string[]) => set.filter((id) => id.startsWith("loop:")).map((id) => it_(id).answerText);
    expect(loops(ch.skills.A)).toEqual(["Fm, E♭, D♭, C7", "Gm, F, E♭, D7"]);
    expect(loops(ch.skills.B)).toEqual(["Dm, C, B♭, A7", "Am, G, F, E7"]);
    const songs = (set: string[]) => set.filter((id) => id.startsWith("song:")).map((id) => choiceOf(it_(id)));
    expect(songs(ch.skills.A)).toEqual(["cha-cha-chá", "bossa nova", "salsa", "Afro-Cuban jazz"]);
    expect([...songs(ch.skills.B)].sort()).toEqual([...songs(ch.skills.A)].sort());
    expect(ch.skills.A.filter((id) => id.startsWith("notes:")).map((id) => names(it_(id)))).toEqual(["C E♭ G", "B♭ D F", "A♭ C E♭", "G B D F", "F A♭ C", "C E G B♭"]);
  });
});

describe("T28 Pentatonics over Chords, against the key (page 65)", () => {
  const ch = chapterOf("book-t28")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  /** The key writes the upper names: 9 and 13 (and 2 or 6 where page 1 does); the game's keys take both. */
  const deg = (id: string) => seqOf(it_(id)).replace(/2\/9/g, "9").replace(/6\/13/g, "13").replace(/4\/11/g, "11");
  it("exercises 1 to 4", () => {
    expect(step("1 ").map((id) => it_(id).answerText)).toEqual([
      "F: F G A C D", "C: C D E G A", "G: G A B D E",
      "G: G A B D E", "D: D E F♯ A B", "A: A B C♯ E F♯",
      "B♭: B♭ C D F G", "F: F G A C D", "C: C D E G A",
      "E♭: E♭ F G B♭ C", "B♭: B♭ C D F G", "F: F G A C D",
      "A: A B C♯ E F♯", "E: E F♯ G♯ B C♯", "B: B C♯ D♯ F♯ G♯",
    ]);
    expect(step("2 ").map((id) => it_(id).answerText)).toEqual(["F", "D♭", "C", "C", "F", "B♭"].map((x) => `${x} pentatonic`));
    expect(step("3 ").map(deg)).toEqual(["5 13 7 9 3", "9 3 ♯11 13 7", "5 13 7 9 3", "9 3 ♯11 13 7"]);
    expect(step("4 ").map((id) => it_(id).answerText)).toEqual([
      "D♭ pentatonic, D♭ E♭ F A♭ B♭", "G♭ pentatonic, G♭ A♭ B♭ D♭ E♭", "A♭ pentatonic, A♭ B♭ C E♭ F", "E♭ pentatonic, E♭ F G B♭ C",
    ]);
  });
  it("the pages and X1 to X3", () => {
    expect(["color:F:D:m7", "color:C:D:m7", "color:G:D:m7", "color:G:G:7", "color:F:G:7", "color:D♭:G:7alt"].map(deg)).toEqual([
      "♭3 11 5 ♭7 1", "♭7 1 9 11 5", "11 5 13 1 9", "1 9 3 5 13", "♭7 1 9 11 5", "♯11 ♭13 ♭7 ♭9 ♯9",
    ]);
    expect(it_("thirds:C").answerText).toBe("C E, D G, E A, G C, A D");
    expect(["fours:C:1", "fours:C:2", "fours:C:3"].map((id) => names(it_(id)))).toEqual(["C D E G", "D E G A", "E G A C"]);
    expect(names(it_("adds:C"))).toBe("C♯");
    expect(names(it_("minor:C"))).toBe("A C D E G");
    expect(it_("out:A:m").answerText).toBe("B♭ minor pentatonic, B♭ D♭ E♭ F A♭");
  });
  it("skills", () => {
    const r3 = (set: string[]) => set.filter((id) => id.startsWith("roots3:")).map((id) => it_(id).answerText);
    expect(r3(ch.skills.A)).toEqual(["F C G", "G D A", "B♭ F C", "D A E"]);
    expect(r3(ch.skills.B)).toEqual(["E♭ B♭ F", "A E B", "E B F♯", "A♭ E♭ B♭"]);
    const safe = (set: string[]) => set.filter((id) => id.startsWith("safe:")).map((id) => it_(id).answerText?.split(" ")[0]);
    expect(safe(ch.skills.A)).toEqual(["F", "D♭", "C", "C", "F", "B♭"]);
    expect(safe(ch.skills.B)).toEqual(["B♭", "G♭", "G", "F", "B♭", "E♭"]);
    expect(["iivi:C", "iivi:F", "blues:C", "blues:F"].map((id) => it_(id).answerText)).toEqual(["F D♭ G", "B♭ G♭ C", "C F G", "F B♭ C"]);
    const hear = (set: string[]) => set.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)));
    expect(hear(ch.skills.A)).toEqual(["major", "pentatonic", "Dorian", "pentatonic", "major", "Dorian"]);
    expect(hear(ch.skills.B)).toEqual(["Dorian", "pentatonic", "major", "Dorian", "pentatonic", "major"]);
    expect(check(it_("out:C"), notes("C♯ D♯ F G♯ A♯")).ok).toBe(true);
  });
});

describe("TE1 Scale and Arpeggio Fingerings, against the key (page 67)", () => {
  const ch = chapterOf("book-te1")!;
  const it_ = (id: string) => ch.item(id);
  const step = (name: string) => ch.steps.find((s) => s.name.startsWith(name))!.sheet;
  const ans = (id: string) => {
    const i = it_(id);
    return i.answer.kind === "seq" ? seqOf(i) : i.answer.kind === "choice" ? choiceOf(i) : i.answer.kind === "number" ? String(i.answer.n) : names(i);
  };
  it("exercises 1 to 4", () => {
    expect(step("1 ").map(ans)).toEqual(["5 4 3 2 1 3 2 1", "1 2 3 1 2 3 4 5", "D", "C", "5 4 3 2 1 3 2 1", "1 2 3 4 1 2 3 4", "C", "C", "5 4 3 2 1 3 2 1"]);
    expect(step("2 ").map(ans)).toEqual(["C F", "F C", "C F", "F C", "C♭ F", "C and F"]);
    expect(step("3 ").slice(0, 2).map(ans)).toEqual(["1 2 3 1 2 3 4 5", "1 2 3 1 2 3 4 1 2 3 1 2 3 4 5"]);
    expect(it_("first:rh:C").answer).toMatchObject({ kind: "number", n: 8 });
    expect(ans("top:lh:B♭")).toBe("2 3");
    expect(ans("top:rh:C")).toBe("5 1");
    expect(step("4 ").map(ans)).toEqual(["5 4 2 1", "5 3 2 1", "5 4 2 1", "5 3 2 1", "3 2 1 3", "3 1 4 2", "G F", "G♭ major"]);
    expect(check(it_("thumb:G♭"), notes("B F")).ok).toBe(true);
    expect(check(it_("thumb:B♭"), notes("B♭ F")).why).toMatch(/black key/);
  });
  it("extra credit", () => {
    expect(step("X1").map(ans)).toEqual(["none", "C", "E", "F and C", "C♭ and F"]);
    expect(check(it_("meet:C"), { kind: "choice", value: "C" }).why).toMatch(/not together/);
    expect(step("X2").map(ans)).toEqual(["the right hand", "the right hand", "the left hand", "the left hand"]);
    expect(["Am", "Em", "Bm", "G♯m", "Dm", "Gm", "Cm", "Fm"].map((k) => ans(`change:${k}`))).toEqual(Array(8).fill("neither"));
    expect(step("X3").map(ans)).toEqual(["5 3 2 1 3 2 1", "1 2 3 1 2 3 5", "5 4 2 1 4 2 1", "1 2 3 1 2 3 5"]);
  });
  it("skills", () => {
    expect(ch.skills.A.map(ans)).toEqual([
      "2 1 2 3 4 1 2 3", "5 4 3 2 1 3 2 1", "G", "A", "C F", "F C", "C F", "5 4 3 2 1 3 2 1", "1 2 3 1 2 3 4 5", "8", "5 1",
      "5 4 2 1", "5 3 2 1", "3 2 1 3", "C", "E", "F and C", "the right hand", "the right hand", "the left hand", "the left hand",
    ]);
    expect(ch.skills.B.map(ans)).toEqual([
      "2 3 1 2 3 1 2 3", "5 4 3 2 1 3 2 1", "G", "A", "F C", "F C", "C♭ F", "5 4 3 2 1 3 2 1", "1 2 3 1 2 3 4 5", "8", "5 1",
      "5 4 2 1", "5 3 2 1", "3 1 4 2", "C♭ and F", "C", "none", "the left hand", "the left hand", "the right hand", "the right hand",
    ]);
    expect(check(it_("read:rh:F"), { kind: "seq", values: "12312345".split("") }).why).toMatch(/C's right hand/);
    expect(check(it_("arp:lh:D"), { kind: "seq", values: ["5", "4", "2", "1"] }).why).toMatch(/C's shape/);
  });
});

/** The answer each item calls right, given back to it. */
function rightGiven(item: BookItem): Given {
  const a = item.answer;
  switch (a.kind) {
    case "notes":
      return { kind: "notes", notes: a.notes };
    case "number":
      return { kind: "number", n: a.n };
    case "choice":
      return { kind: "choice", value: a.right[0] };
    case "seq":
      return { kind: "seq", values: a.right };
    case "key":
      return { kind: "key", midi: a.midis?.length ? a.midis[0] : 60 + (a.pcs?.[0] ?? 0) };
  }
}

const allIds = (ch: Chapter) => [...new Set([...ch.steps.flatMap((s) => [...s.sheet, ...(s.pool ?? [])]), ...ch.skills.A, ...ch.skills.B])];

const names = (item: BookItem) => (item.answer.kind === "notes" ? item.answer.notes.map(noteName).join(" ") : "");
const numberOf = (item: BookItem) => (item.answer.kind === "number" ? item.answer.n : NaN);
const choiceOf = (item: BookItem) => (item.answer.kind === "choice" ? item.answer.right[0] : "");
const seqOf = (item: BookItem) => (item.answer.kind === "seq" ? item.answer.right.join(" ") : "");
const notes = (s: string): Given => ({ kind: "notes", notes: s.split(" ").map(parseNote) });

describe("every chapter", () => {
  it("lists the 33 chapters with a Skills Check, in the book's order", () => {
    expect(BOOK).toHaveLength(33);
    expect(BOOK[0].code).toBe("T00");
    expect(BOOK.at(-1)?.code).toBe("TE1");
    expect(BOOK.find((b) => b.code === "T02")?.game).toBe("triads");
  });

  for (const ch of CHAPTERS) {
    describe(ch.code, () => {
      it("builds every item and takes its own right answer", () => {
        for (const id of allIds(ch)) {
          const item = ch.item(id);
          expect(check(item, rightGiven(item)).ok, `${ch.code} ${id}`).toBe(true);
          expect(item.label.length, id).toBeGreaterThan(0);
          const a = item.answer;
          if (a.kind === "choice") {
            for (const r of a.right) expect(a.options, id).toContain(r);
            expect(new Set(a.options).size, id).toBe(a.options.length);
          }
          if (a.kind === "number") {
            expect(a.n, id).toBeGreaterThanOrEqual(a.from ?? 0);
            expect(a.n, id).toBeLessThanOrEqual(a.to);
          }
          if (a.kind === "seq") for (const r of a.right) expect(a.tokens, id).toContain(r);
          if ((a.kind === "notes" || a.kind === "seq") && a.labels) expect(a.labels.length, id).toBe(a.kind === "notes" ? a.notes.length : a.right.length);
          // A key to tap must be on the keyboard shown.
          const keys = item.show?.keys;
          if (a.kind === "key" && keys) {
            const hi = keys.start + 12 * (keys.octaves ?? 1) + (keys.closeTop ? 1 : 0);
            const on = Array.from({ length: hi - keys.start }, (_, i) => keys.start + i).filter((m) => (a.midis ?? []).includes(m) || (a.pcs ?? []).includes(m % 12));
            expect(on.length, id).toBeGreaterThan(0);
          }
        }
      });

      it("turns down a wrong answer", () => {
        for (const id of allIds(ch)) {
          const item = ch.item(id);
          const a = item.answer;
          let wrong: Given | null = null;
          if (a.kind === "number") wrong = { kind: "number", n: a.n === a.to ? a.n - 1 : a.n + 1 };
          if (a.kind === "choice") {
            const w = a.options.find((o) => !a.right.includes(o));
            if (w) wrong = { kind: "choice", value: w };
          }
          if (a.kind === "notes") wrong = { kind: "notes", notes: a.notes.map((n, i) => (i === 0 ? { letter: n.letter, acc: n.acc === 1 ? 0 : 1 } : n)) };
          if (wrong) expect(check(item, wrong).ok, id).toBe(false);
        }
      });

      it("deals a round for every step, the whole page and both Skills Check sets", () => {
        const stages = chapterStages(ch);
        expect(stages).toHaveLength(ch.steps.length + 3);
        for (let s = 0; s < stages.length; s++)
          for (const v of ["sheet", "new"]) {
            const ids = roundItems(ch, s, v, {}, seededRng(s + 1));
            expect(ids.length, `${stages[s].name} ${v}`).toBeGreaterThan(0);
            for (const id of ids) expect(() => ch.item(id)).not.toThrow();
          }
        expect(roundItems(ch, ch.steps.length + 1, "sheet", {})).toEqual(ch.skills.A);
        expect(roundItems(ch, ch.steps.length + 2, "new", {})).toEqual(ch.skills.B);
      });

      it("is a game with a name and item labels", () => {
        const g = `book-${ch.id}` as const;
        expect(chapterOf(g)).toBe(ch);
        expect(gameInfo(g)?.name).toBe(`${ch.code} ${ch.title}`);
        expect(itemLabel(g, ch.steps[0].sheet[0])).toBe(ch.item(ch.steps[0].sheet[0]).label);
      });
    });
  }
});

/* The sheet's answers, read from the Skills Check Key (17 Dec 2026 revision). */

describe("T00 Find the Notes, against the key (page 1)", () => {
  const ch = chapterOf("book-t00")!;
  const it_ = (id: string) => ch.item(id);
  it("exercise 1: four Cs, three Fs", () => {
    expect(numberOf(it_("count:C"))).toBe(4);
    expect(numberOf(it_("count:F"))).toBe(3);
  });
  it("exercise 2: the eight keys, black keys either way round", () => {
    const want = ["D", "A", "F♯ G♭", "B", "E", "D♯ E♭", "G", "A♯ B♭"];
    ch.steps[1].sheet.forEach((id, i) => expect(check(it_(id), notes(want[i])).ok, id).toBe(true));
    expect(check(it_("name:66"), notes("G♭ F♯")).ok).toBe(true);
    expect(check(it_("name:66"), notes("F♯")).ok).toBe(false);
  });
  it("exercise 3, 4 and X1", () => {
    expect(names(it_("other:C♯"))).toBe("D♭");
    expect(names(it_("other:A♯"))).toBe("B♭");
    const half = ["F", "C", "G♯", "E", "B", "D♭"];
    ch.steps[3].sheet.forEach((id, i) => expect(names(it_(id)), id).toBe(half[i]));
    expect(check(it_("half:down:D"), notes("C♯")).ok).toBe(false);
    expect(check(it_("half:down:D"), notes("C♯")).why).toContain("Right key");
    expect(["E♯", "B♯", "C♭", "F♭"].map((x) => names(it_(`x1:${x}`)))).toEqual(["F", "C", "B", "E"]);
  });
  it("X2: octave names", () => {
    expect(ch.steps[5].sheet.map((id) => choiceOf(it_(id)))).toEqual(["C2", "G2", "C3", "E3", "C4", "A4", "C5"]);
  });
});

describe("N1 The Grand Staff, against the key (page 3)", () => {
  const ch = chapterOf("book-n1")!;
  const it_ = (id: string) => ch.item(id);
  it("exercises 1 and 2", () => {
    expect(ch.steps[0].sheet.map((id) => names(it_(id))).join(" ")).toBe("G C E A F D F B E");
    expect(ch.steps[1].sheet.map((id) => names(it_(id))).join(" ")).toBe("F C G E A B A D G");
  });
  it("exercise 3: lines and spaces from the bottom; the clefs' lines", () => {
    expect(ch.steps[2].sheet.slice(0, 6).map((id) => numberOf(it_(id)))).toEqual([2, 3, 4, 2, 2, 3]);
    expect(numberOf(it_("clef:treble"))).toBe(2);
    expect(numberOf(it_("clef:bass"))).toBe(4);
  });
  it("exercise 4: the exact key", () => {
    const want = [60, 67, 53, 72, 48];
    ch.steps[3].sheet.forEach((id, i) => {
      const a = it_(id).answer;
      expect(a.kind === "key" && a.midis, id).toEqual([want[i]]);
    });
    expect(check(it_("piano:C4"), { kind: "key", midi: 72 }).ok).toBe(false);
  });
  it("X1 and X2", () => {
    expect(ch.steps[4].sheet.map((id) => names(it_(id))).join(" ")).toBe("A G C D C B F E");
    expect(["two:treble:E", "two:treble:F", "two:bass:A"].map((id) => choiceOf(it_(id)))).toEqual(["space 4", "line 5", "line 5"]);
    // Set B: treble D's other place is line 4; middle C's is treble space 3.
    expect(choiceOf(it_("two:treble:D"))).toBe("line 4");
    expect(choiceOf(it_("two:treble:C"))).toBe("space 3");
  });
  it("skill 5, set A: treble line 2 G, treble space 3 C, bass line 4 F, bass space 1 A", () => {
    expect(ch.skills.A.filter((id) => id.startsWith("spot:")).map((id) => names(it_(id)))).toEqual(["G", "C", "F", "A"]);
    expect(ch.skills.B.filter((id) => id.startsWith("spot:")).map((id) => names(it_(id)))).toEqual(["D", "A", "B", "E"]);
  });
});

describe("T01 Intervals, against the key (page 5)", () => {
  const ch = chapterOf("book-t01")!;
  const it_ = (id: string) => ch.item(id);
  const counts = (ids: string[]) => ids.filter((id) => id.startsWith("count:")).map((id) => numberOf(it_(id)));
  const named = (ids: string[]) => ids.filter((id) => id.startsWith("name:")).map((id) => choiceOf(it_(id)));
  it("exercise 1", () => {
    expect(counts(ch.steps[0].sheet)).toEqual([3, 2, 6, 0, 1, 4]);
    expect(named(ch.steps[0].sheet)).toEqual(["Major 3rd", "Minor 3rd", "Perfect 5th", "Minor 2nd", "Major 2nd", "Perfect 4th"]);
  });
  it("exercise 2", () => {
    expect(counts(ch.steps[1].sheet)).toEqual([3, 2, 6, 1, 0, 4]);
    expect(named(ch.steps[1].sheet)).toEqual(["Major 3rd", "Minor 3rd", "Perfect 5th", "Major 2nd", "Minor 2nd", "Perfect 4th"]);
  });
  it("exercise 3", () => {
    expect(ch.steps[2].sheet.map((id) => (id.startsWith("tname") ? choiceOf(it_(id)) : numberOf(it_(id))))).toEqual(["Minor 2nd", "Minor 3rd", "Tritone", "Perfect 5th", 1, 3, 4, 11]);
  });
  it("exercise 4: six from G, F and D; either name of a black key", () => {
    const from = (r: string) => ch.steps[3].sheet.filter((id) => id.startsWith(`from:${r}:`)).map((id) => (it_(id).answer as { notes: { letter: string; acc: number }[] }).notes.map((n) => pc(n as never))[0]);
    const pcs = (s: string) => s.split(" ").map((x) => pc(parseNote(x)));
    expect(from("G")).toEqual(pcs("G A♭ A B♭ B D"));
    expect(from("F")).toEqual(pcs("F G♭ G A♭ A C"));
    expect(from("D")).toEqual(pcs("D E♭ E F F♯ A"));
    expect(check(it_("from:G:m2"), notes("G♯")).ok).toBe(true);
    expect(check(it_("from:G:m2"), notes("A♭")).ok).toBe(true);
    expect(check(it_("from:D:M3"), notes("F")).ok).toBe(false);
  });
  it("X1 going down, X2 flips", () => {
    expect(counts(ch.steps[4].sheet)).toEqual([2, 3, 6, 0, 3, 1]);
    expect(named(ch.steps[4].sheet)).toEqual(["Minor 3rd", "Major 3rd", "Perfect 5th", "Minor 2nd", "Major 3rd", "Major 2nd"]);
    expect(ch.steps[5].sheet.map((id) => choiceOf(it_(id)))).toEqual(["Minor 7th", "Major 6th", "Perfect 4th", "Tritone"]);
  });
  it("skills, set A and set B", () => {
    expect(counts(ch.skills.A)).toEqual([2, 6, 4, 1]);
    expect(counts(ch.skills.B)).toEqual([2, 3, 6, 1]);
    expect(ch.skills.A.filter((id) => id.startsWith("flip:")).map((id) => choiceOf(it_(id)))).toEqual(["Minor 6th", "Major 7th", "Perfect 5th", "Minor 3rd"]);
    expect(ch.skills.B.filter((id) => id.startsWith("flip:")).map((id) => choiceOf(it_(id)))).toEqual(["Major 6th", "Minor 7th", "Perfect 4th", "Major 3rd"]);
    expect(ch.skills.A.filter((id) => id.startsWith("song:")).map((id) => choiceOf(it_(id)))).toEqual(["Perfect 5th", "Major 3rd", "Minor 3rd", "Minor 2nd"]);
    expect(ch.skills.B.filter((id) => id.startsWith("song:")).map((id) => choiceOf(it_(id)))).toEqual(["Major 2nd", "Unison", "Perfect 4th", "Octave"]);
  });
});

describe("T03 The Major Scale Pattern, against the key (page 8)", () => {
  const ch = chapterOf("book-t03")!;
  const it_ = (id: string) => ch.item(id);
  it("exercise 1 and 2", () => {
    expect(seqOf(it_("walk"))).toBe("2 2 1 2 2 2 1");
    expect(choiceOf(it_("short"))).toBe("3 to 4 and 7 to 8");
    expect(names(it_("scale:G"))).toBe("G A B C D E F♯ G");
    expect(names(it_("scale:D"))).toBe("D E F♯ G A B C♯ D");
    expect(names(it_("scale:A"))).toBe("A B C♯ D E F♯ G♯ A");
  });
  it("exercise 3", () => {
    expect(names(it_("home:G"))).toBe("D");
    expect(names(it_("home:D"))).toBe("A");
    expect(names(it_("sharps:D"))).toBe("F♯ C♯");
    expect(check(it_("sharps:A"), notes("G♯ F♯ C♯")).ok).toBe(true);
    expect(check(it_("sharps:A"), notes("G♯ F♯ F")).ok).toBe(false);
    expect(names(it_("newest:D"))).toBe("C♯");
    expect(names(it_("newest:A"))).toBe("G♯");
    expect(numberOf(it_("degree:A"))).toBe(7);
  });
  it("exercise 4: fingers and turns in A major", () => {
    expect(seqOf(it_("finger:rh:A"))).toBe("1 2 3 1 2 3 4 5");
    expect(seqOf(it_("finger:lh:A"))).toBe("5 4 3 2 1 3 2 1");
    expect(names(it_("tuck:rh:A"))).toBe("C♯ D");
    expect(names(it_("tuck:lh:A"))).toBe("E F♯");
  });
  it("X1, X2, X4", () => {
    expect(names(it_("scale:E"))).toBe("E F♯ G♯ A B C♯ D♯ E");
    expect(names(it_("newest:E"))).toBe("D♯");
    expect(names(it_("scale:B"))).toBe("B C♯ D♯ E F♯ G♯ A♯ B");
    expect(names(it_("newest:B"))).toBe("A♯");
    expect(names(it_("scale:F"))).toBe("F G A B♭ C D E F");
    expect(check(it_("scale:F"), notes("F G A A♯ C D E F")).why).toContain("Every letter once");
    expect(check(it_("meet:G"), notes("E B")).ok).toBe(true);
    expect(names(it_("meet:D"))).toBe("F♯ B");
    expect(seqOf(it_("finger:lh:B"))).toBe("4 3 2 1 4 3 2 1");
    expect(seqOf(it_("finger:rh:F"))).toBe("1 2 3 4 1 2 3 4");
  });
  it("skill 7: the wrong note", () => {
    expect(["wrong:D:3", "wrong:G:7", "wrong:A:3"].map((id) => choiceOf(it_(id)))).toEqual(["F♯", "F♯", "C♯"]);
    expect(["wrong:A:7", "wrong:D:7", "wrong:G:6"].map((id) => choiceOf(it_(id)))).toEqual(["G♯", "C♯", "E"]);
  });
});

describe("T04 The Number System, against the key (page 10)", () => {
  const ch = chapterOf("book-t04")!;
  const it_ = (id: string) => ch.item(id);
  it("exercise 1: degrees 1 2 4 5 6", () => {
    const row = (k: string) => [1, 2, 4, 5, 6].map((d) => names(it_(`deg:${k}:${d}`))).join(" ");
    expect(row("G")).toBe("G A C D E");
    expect(row("D")).toBe("D E G A B");
    expect(row("A")).toBe("A B D E F♯");
  });
  it("exercise 2: names and jobs", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((d) => choiceOf(it_(`dname:${d}`)))).toEqual(["Tonic", "Supertonic", "Mediant", "Subdominant", "Dominant", "Submediant", "Leading tone"]);
    expect(["1", "4", "5"].map((j) => choiceOf(it_(`job:${j}`)))).toEqual(["home", "the step away", "the lean"]);
    expect([choiceOf(it_("why:dom")), choiceOf(it_("why:sub")), choiceOf(it_("why:under"))]).toEqual(["a 5th", "below home", "under"]);
  });
  it("exercise 3: G major's chords", () => {
    expect(["I", "ii", "iii", "IV", "V", "vi", "vii°"].map((n) => choiceOf(it_(`ch:G:${n}`)))).toEqual(["G", "Am", "Bm", "C", "D", "Em", "F♯dim"]);
  });
  it("exercise 4, X1, X2, X3", () => {
    expect(names(it_("tune:twinkle:G"))).toBe("G G D D E E D");
    expect(names(it_("tune:twinkle:D"))).toBe("D D A A B B A");
    expect(names(it_("tune:twinkle:A"))).toBe("A A E E F♯ F♯ E");
    expect(["step", "3rd", "5th"].map((m) => names(it_(`mirror:G:${m}`)))).toEqual(["F♯ A", "E B", "C D"]);
    expect(seqOf(it_("loop:G:1564"))).toBe("G D Em C");
    expect(seqOf(it_("loop:G:251"))).toBe("Am D G");
    expect(seqOf(it_("loop:D:1564"))).toBe("D A Bm G");
    expect(seqOf(it_("loop:D:251"))).toBe("Em A D");
    expect(names(it_("tune:mary:G"))).toBe("B A G A B B B");
    expect(names(it_("tune:ode:G"))).toBe("B B C D D C B A");
    expect(names(it_("tune:mary:D"))).toBe("F♯ E D E F♯ F♯ F♯");
    expect(names(it_("tune:ode:D"))).toBe("F♯ F♯ G A A G F♯ E");
  });
  it("skills, set A and set B", () => {
    expect(["deg:G:4", "deg:D:5", "deg:A:2", "deg:G:6"].map((id) => names(it_(id)))).toEqual(["C", "A", "B", "E"]);
    expect(["deg:D:4", "deg:A:5", "deg:G:2", "deg:D:6"].map((id) => names(it_(id)))).toEqual(["G", "E", "A", "B"]);
    expect(["ch:G:V", "ch:D:ii", "ch:A:IV", "ch:C:vi", "ch:G:I"].map((id) => choiceOf(it_(id)))).toEqual(["D", "Em", "D", "Am", "G"]);
    expect(["ch:D:V", "ch:A:vi", "ch:G:ii", "ch:C:IV", "ch:A:I"].map((id) => choiceOf(it_(id)))).toEqual(["A", "F♯m", "Am", "F", "A"]);
    expect(["G", "D", "A", "C"].map((k) => names(it_(`ofs:${k}`)))).toEqual(["G C D", "D G A", "A D E", "C F G"]);
    expect(["mirror:D:step", "mirror:D:3rd", "mirror:D:5th", "mirror:A:step", "mirror:A:3rd", "mirror:A:5th"].map((id) => names(it_(id)))).toEqual(["C♯ E", "B F♯", "G A", "G♯ B", "F♯ C♯", "D E"]);
    expect(["IV", "ii", "vii°", "V", "vi"].map((n) => choiceOf(it_(`case:${n}`)))).toEqual(["major", "minor", "diminished", "major", "minor"]);
  });
});

describe("T05 The 1, 4 and 5 Chords, against the key (page 12)", () => {
  const ch = chapterOf("book-t05")!;
  const it_ = (id: string) => ch.item(id);
  it("exercises 1 and 2, X1", () => {
    expect(ch.steps[0].sheet.map((id) => names(it_(id)))).toEqual(["F A C", "G B D", "G B D", "C E G", "D F♯ A"]);
    expect(ch.steps[3].sheet.map((id) => names(it_(id)))).toEqual(["D F♯ A", "G B D", "A C♯ E", "A C♯ E", "D F♯ A", "E G♯ B"]);
  });
  it("exercise 3: jobs in C and in G; both keys", () => {
    expect(ch.steps[1].sheet.slice(0, 6).map((id) => choiceOf(it_(id)))).toEqual(["1", "4", "5", "1", "4", "5"]);
    expect(choiceOf(it_("both"))).toBe("C Major and G Major");
  });
  it("exercise 4: the loops", () => {
    expect(seqOf(it_("loop:G:1451"))).toBe("G Major C Major D Major G Major");
    expect(seqOf(it_("loop:C:151"))).toBe("C Major G Major C Major");
    expect(seqOf(it_("loop:G:151"))).toBe("G Major D Major G Major");
    expect(seqOf(it_("loop:C:14151"))).toBe("C Major F Major C Major G Major C Major");
    expect(seqOf(it_("loop:G:14151"))).toBe("G Major C Major G Major D Major G Major");
  });
  it("X2 and X3", () => {
    const holds = (n: string) => (it_(`holds:${n}`).answer as { right: string[] }).right.join(" and ");
    expect(["C", "D", "E", "F", "G", "A", "B"].map(holds)).toEqual(["1 and 4", "5", "1", "4", "1 and 5", "4", "5"]);
    expect(["little", "howi", "wonder", "whatyou"].map((w) => choiceOf(it_(`tw:${w}`)))).toEqual(["4", "4", "1", "5"]);
    expect(["G", "D", "C"].map((k) => names(it_(`lead:${k}`)))).toEqual(["F♯", "C♯", "B"]);
  });
  it("skill 6 and skill 7", () => {
    expect(["which:G:C", "which:C:G", "which:C:C", "which:G:G"].map((id) => choiceOf(it_(id)))).toEqual(["4", "5", "1", "1"]);
    expect(["lean:C:5", "lean:C:1", "lean:G:1", "lean:G:5"].map((id) => choiceOf(it_(id)))).toEqual(["Leaning: on 5", "Landed: on 1", "Landed: on 1", "Leaning: on 5"]);
  });
});

describe("T06 The Circle of Fifths, against the key (page 14)", () => {
  const ch = chapterOf("book-t06")!;
  const it_ = (id: string) => ch.item(id);
  it("exercise 1: counts and walks", () => {
    expect(ch.steps[0].sheet.filter((id) => id.startsWith("count:")).map((id) => numberOf(it_(id)))).toEqual([1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 6]);
    expect(ch.steps[0].sheet.filter((id) => id.startsWith("walk:")).map((id) => names(it_(id)))).toEqual(["E", "A♭", "G", "D", "B", "D♭"]);
    expect(check(it_("walk:G:2:cw"), notes("A")).ok).toBe(true);
    expect(check(it_("walk:A:3:cw"), notes("G♭")).ok).toBe(true);
  });
  it("exercise 2: the orders and six keys", () => {
    expect(names(it_("order:sharps"))).toBe("F♯ C♯ G♯ D♯ A♯ E♯");
    expect(names(it_("order:flats"))).toBe("B♭ E♭ A♭ D♭ G♭ C♭");
    expect(["A", "E♭", "B", "A♭", "E", "G♭"].map((k) => names(it_(`sig:${k}`)))).toEqual(["F♯ C♯ G♯", "B♭ E♭ A♭", "F♯ C♯ G♯ D♯ A♯", "B♭ E♭ A♭ D♭", "F♯ C♯ G♯ D♯", "B♭ E♭ A♭ D♭ G♭ C♭"]);
  });
  it("exercise 3 and 4, X1", () => {
    expect(["A", "E", "B", "F♯", "F", "E♭", "A♭", "G♭"].map((k) => names(it_(`newest:${k}`)))).toEqual(["G♯", "D♯", "A♯", "E♯", "B♭", "A♭", "D♭", "C♭"]);
    expect(names(it_("scale:E"))).toBe("E F♯ G♯ A B C♯ D♯");
    expect(names(it_("scale:B♭"))).toBe("B♭ C D E♭ F G A");
    expect(names(it_("scale:B"))).toBe("B C♯ D♯ E F♯ G♯ A♯");
    expect(names(it_("scale:A♭"))).toBe("A♭ B♭ C D♭ E♭ F G");
    expect(names(it_("scale:C♯"))).toBe("C♯ D♯ E♯ F♯ G♯ A♯ B♯");
    expect(names(it_("scale:C♭"))).toBe("C♭ D♭ E♭ F♭ G♭ A♭ B♭");
  });
  it("X2 and X3", () => {
    expect(ch.steps[5].sheet.map((id) => names(it_(id)))).toEqual(["E", "B♭", "G", "D♭", "B", "F"]);
    expect(ch.steps[6].sheet.map((id) => names(it_(id)))).toEqual(["E", "B", "D", "G", "F♯", "C"]);
  });
  it("skills, set A and set B", () => {
    expect(["walk:G:2:cw", "walk:E♭:1:back", "walk:A:3:cw", "walk:F:2:back"].map((id) => it_(id).answerText)).toEqual(["A", "A♭", "F♯/G♭", "E♭"]);
    expect(["walk:D:2:cw", "walk:A♭:1:back", "walk:C:3:back", "walk:B:1:cw"].map((id) => it_(id).answerText)).toEqual(["E", "D♭", "E♭", "F♯/G♭"]);
    expect(["G", "D♭", "D", "B♭"].map((k) => names(it_(`newest:${k}`)))).toEqual(["F♯", "G♭", "C♯", "E♭"]);
    expect(["E", "A♭", "F♯", "F"].map((k) => names(it_(`newest:${k}`)))).toEqual(["D♯", "D♭", "E♯", "B♭"]);
    expect(seqOf(it_("wheel:C"))).toBe("G D A E B F♯/G♭ D♭ A♭ E♭ B♭ F");
    expect(seqOf(it_("wheel:bottom"))).toBe("D♭ A♭ E♭ B♭ F C G D A E B");
    expect(names(it_("scale:D♭"))).toBe("D♭ E♭ F G♭ A♭ B♭ C");
  });
});

describe("T13 The Minor Scales, against the key (page 16)", () => {
  const ch = chapterOf("book-t13")!;
  const it_ = (id: string) => ch.item(id);
  it("exercise 1: three forms from E, D and G", () => {
    expect(ch.steps[0].sheet.map((id) => names(it_(id)))).toEqual([
      "E F♯ G A B C D E", "E F♯ G A B C D♯ E", "E F♯ G A B C♯ D♯ E",
      "D E F G A B♭ C D", "D E F G A B♭ C♯ D", "D E F G A B C♯ D",
      "G A B♭ C D E♭ F G", "G A B♭ C D E♭ F♯ G", "G A B♭ C D E F♯ G",
    ]);
  });
  it("exercise 2: the twins", () => {
    expect(ch.steps[1].sheet.map((id) => it_(id).answerText)).toEqual(["E minor", "D minor", "B minor", "G minor", "D major", "E♭ major", "A major", "B♭ major"]);
  });
  it("exercise 3: the raised 7th, the 5 chord, the 7th on top", () => {
    expect(ch.steps[2].sheet.map((id) => names(it_(id)))).toEqual([
      "D♯", "B D♯ F♯", "B D♯ F♯ A",
      "C♯", "A C♯ E", "A C♯ E G",
      "F♯", "D F♯ A", "D F♯ A C",
      "B", "G B D", "G B D F",
    ]);
  });
  it("exercise 4 and the extras", () => {
    expect(ch.steps[3].sheet.map((id) => choiceOf(it_(id)))).toEqual(["harmonic", "melodic", "natural", "harmonic", "melodic", "natural"]);
    expect(names(it_("phryg:A"))).toBe("A B♭ C♯ D E F G A");
    expect(seqOf(it_("andal:E"))).toBe("Em D C B");
    expect(seqOf(it_("andal:D"))).toBe("Dm C B♭ A");
    expect(names(it_("jazz:A:up"))).toBe("A B C D E F♯ G♯ A");
    expect(names(it_("jazz:A:down"))).toBe("A G♯ F♯ E D C B A");
  });
  it("skills 3 and 4, set A and set B", () => {
    expect(["twin:major:D", "twin:major:B♭", "twin:minor:F♯", "twin:minor:G"].map((id) => it_(id).answerText)).toEqual(["B minor", "G minor", "A major", "B♭ major"]);
    expect(["C", "B", "F"].map((r) => `${names(it_(`r7:${r}`))}, ${names(it_(`five:${r}`))}`)).toEqual(["B, G B D", "A♯, F♯ A♯ C♯", "E, C E G"]);
  });
});

describe("T07 Inversions, against the key (page 18)", () => {
  const ch = chapterOf("book-t07")!;
  const it_ = (id: string) => ch.item(id);
  it("exercise 1: three positions of F Major, D Major, A Minor", () => {
    expect(ch.steps[0].sheet.map((id) => names(it_(id)))).toEqual(["F A C A C F C F A", "D F♯ A F♯ A D A D F♯", "A C E C E A E A C"]);
  });
  it("exercise 2 and X1: chord and position", () => {
    expect(ch.steps[1].sheet.map((id) => choiceOf(it_(id)))).toEqual(["F Major, second", "A Minor, first", "D Minor, root", "D Major, first", "G Major, first", "E Minor, second"]);
    expect(ch.steps[4].sheet.map((id) => choiceOf(it_(id)))).toEqual(["F Minor, first", "E♭ Major, second", "B Major, first", "C Minor, second", "A Major, first", "B♭ Major, second"]);
  });
  it("exercise 3: chart names and slash chords", () => {
    expect(ch.steps[2].sheet.slice(0, 4).map((id) => choiceOf(it_(id)))).toEqual(["G/B, 6", "F/C, 6/4", "D/F♯, 6", "A/E, 6/4"]);
    expect(ch.steps[2].sheet.slice(4).map((id) => names(it_(id)))).toEqual(["E G C", "D G B", "A C F"]);
  });
  it("exercise 4: the flips", () => {
    expect(ch.steps[3].sheet.map((id) => choiceOf(it_(id)))).toEqual(["Minor 6th", "Perfect 4th", "Major 2nd", "Minor 3rd", "Major 7th", "Tritone"]);
  });
  it("X2 and X3", () => {
    expect(names(it_("bass"))).toBe("C B A G F E D G");
    expect(["xpos:G/B", "xpos:Em/G", "xpos:C/E"].map((id) => choiceOf(it_(id)))).toEqual(["first", "first", "first"]);
    expect(ch.steps[6].sheet.map((id) => numberOf(it_(id)))).toEqual([2, 8, 8, 2, 4, 6]);
  });
  it("skills, set A", () => {
    expect(["pos:F:maj:1", "pos:D:min:2", "pos:G:maj:2", "pos:E:min:1"].map((id) => names(it_(id)))).toEqual(["A C F", "A D F", "D G B", "G B E"]);
    expect(["name:A-D-F", "name:G-C-E", "name:A-C-F", "name:D-G-B"].map((id) => choiceOf(it_(id)))).toEqual(["D Minor, second", "C Major, second", "F Major, first", "G Major, second"]);
    expect(["chart:C:maj:1", "chart:G:maj:2", "chart:F:maj:1", "chart:D:maj:2"].map((id) => choiceOf(it_(id)))).toEqual(["C/E, 6", "G/D, 6/4", "F/A, 6", "D/A, 6/4"]);
    expect(ch.skills.A.filter((id) => id.startsWith("near:")).map((id) => names(it_(id)))).toEqual(["C F A", "B D G", "C E A", "B E G"]);
    expect(ch.skills.A.filter((id) => id.startsWith("flipq:")).map((id) => choiceOf(it_(id)))).toEqual(["Minor 6th", "Perfect 5th", "Major 2nd", "Minor 3rd"]);
  });
  it("skills, set B", () => {
    expect(["pos:A:min:1", "pos:C:maj:2", "pos:D:maj:1", "pos:F:maj:2"].map((id) => names(it_(id)))).toEqual(["C E A", "G C E", "F♯ A D", "C F A"]);
    expect(["name:E-G-C", "name:D-G-B♭", "name:D-F♯-A", "name:E-A-C"].map((id) => choiceOf(it_(id)))).toEqual(["C Major, first", "G Minor, second", "D Major, root", "A Minor, second"]);
    expect(["chart:G:maj:1", "chart:C:maj:2", "chart:D:maj:1", "chart:F:maj:2"].map((id) => choiceOf(it_(id)))).toEqual(["G/B, 6", "C/G, 6/4", "D/F♯, 6", "F/C, 6/4"]);
    expect(ch.skills.B.filter((id) => id.startsWith("near:")).map((id) => names(it_(id)))).toEqual(["G C E", "F♯ A D", "G B E", "F♯ B D"]);
    expect(ch.skills.B.filter((id) => id.startsWith("flipq:")).map((id) => choiceOf(it_(id)))).toEqual(["Major 6th", "Perfect 4th", "Minor 7th", "Tritone"]);
  });
});

describe("T08 Seventh Chords, against the key (page 20)", () => {
  const ch = chapterOf("book-t08")!;
  const it_ = (id: string) => ch.item(id);
  it("exercise 1: all five on A and E", () => {
    expect(ch.steps[0].sheet.map((id) => names(it_(id)))).toEqual([
      "A C♯ E G♯", "A C♯ E G", "A C E G", "A C E♭ G", "A C E♭ G♭",
      "E G♯ B D♯", "E G♯ B D", "E G B D", "E G B♭ D", "E G B♭ D♭",
    ]);
  });
  it("exercise 2: count and name", () => {
    const ex = ch.steps[1].sheet;
    expect(ex.filter((id) => id.startsWith("count:")).map((id) => seqOf(it_(id)))).toEqual(["3 2 3", "3 2 2", "2 3 2", "2 2 3"]);
    expect(ex.filter((id) => id.startsWith("kind:")).map((id) => it_(id).answerText)).toEqual(["Major 7, B♭maj7", "Dominant 7, E♭7", "Minor 7, F♯m7", "Half-diminished, Gø"]);
  });
  it("exercise 3 and 4", () => {
    expect(ch.steps[2].sheet.map((id) => choiceOf(it_(id)))).toEqual(["Fmaj7", "D7", "Gmaj7"]);
    expect(names(it_("sit:F7"))).toBe("F A C E♭ A C E♭ F C E♭ F A E♭ F A C");
    expect(names(it_("sit:Gmaj7"))).toBe("G B D F♯ B D F♯ G D F♯ G B F♯ G B D");
  });
  it("X1, X2, X3", () => {
    expect(ch.steps[4].sheet.map((id) => names(it_(id)))).toEqual(["G B♭ D♭ F♭", "F A♭ C♭ E♭", "D F A♭ C♭", "E♭ G B♭ D", "A♭ C E♭ G♭", "F♯ A C E"]);
    expect(numberOf(it_("dimcount"))).toBe(3);
    expect(check(it_("dimsame"), notes("A D♯ F♯")).ok).toBe(true);
    expect(ch.steps[6].sheet.map((id) => names(it_(id)))).toEqual(["G", "E♭", "B♭", "D"]);
  });
  it("skills, set A", () => {
    expect(["recipe:maj7:deg", "recipe:maj7:count", "recipe:dim7:deg", "recipe:dim7:count"].map((id) => seqOf(it_(id)))).toEqual(["1 3 5 7", "3 2 3", "1 ♭3 ♭5 ♭♭7", "2 2 2"]);
    expect(["Fmaj7", "D7", "A-7", "GM7"].map((s) => names(it_(`sym:${s}`)))).toEqual(["F A C E", "D F♯ A C", "A C E G", "G B D F♯"]);
    expect(["Bø", "E°7", "Aø", "Adim7"].map((s) => names(it_(`sym:${s}`)))).toEqual(["B D F A", "E G B♭ D♭", "A C E♭ G", "A C E♭ G♭"]);
    expect(["Gmaj7", "D7", "Em7", "Bø"].map((s) => names(it_(`sym:${s}`)))).toEqual(["G B D F♯", "D F♯ A C", "E G B D", "B D F A"]);
    expect(["G-B-D-F", "D-F-A-C", "A-C-E♭-G♭", "E-G♯-B-D♯"].map((n) => `${seqOf(it_(`count:${n}`))} ${it_(`kind:${n}`).answerText}`)).toEqual([
      "3 2 2 Dominant 7, G7", "2 3 2 Minor 7, Dm7", "2 2 2 Diminished 7, Adim7", "3 2 3 Major 7, Emaj7",
    ]);
  });
  it("skills, set B", () => {
    expect(["B♭maj7", "E7", "Dm7", "C△"].map((s) => names(it_(`sym:${s}`)))).toEqual(["B♭ D F A", "E G♯ B D", "D F A C", "C E G B"]);
    expect(["Eø", "B°7", "Dm7♭5", "C♯dim7"].map((s) => names(it_(`sym:${s}`)))).toEqual(["E G B♭ D", "B D F A♭", "D F A♭ C", "C♯ E G B♭"]);
    expect(["Fmaj7", "A7", "Dm7", "Eø"].map((s) => names(it_(`sym:${s}`)))).toEqual(["F A C E", "A C♯ E G", "D F A C", "E G B♭ D"]);
    expect(["C-E-G-B", "E-G-B♭-D", "A-C♯-E-G", "B-D-F♯-A"].map((n) => `${seqOf(it_(`count:${n}`))} ${it_(`kind:${n}`).answerText}`)).toEqual([
      "3 2 3 Major 7, Cmaj7", "2 2 3 Half-diminished, Eø", "3 2 2 Dominant 7, A7", "2 3 2 Minor 7, Bm7",
    ]);
  });
});

describe("T09 Chords in a Major Key, against the key (page 22)", () => {
  const ch = chapterOf("book-t09")!;
  const it_ = (id: string) => ch.item(id);
  it("exercise 1: the seven in G major", () => {
    expect(ch.steps[0].sheet.map((id) => it_(id).answerText)).toEqual([
      "A C E G (Am7, ii7)", "B D F♯ A (Bm7, iii7)", "C E G B (Cmaj7, IVmaj7)", "D F♯ A C (D7, V7)", "E G B D (Em7, vi7)", "F♯ A C E (F♯ø7, viiø7)",
    ]);
  });
  it("exercise 2: gaps, quality, triad under", () => {
    expect(ch.steps[1].sheet.map((id) => it_(id).answer.kind === "seq" ? seqOf(it_(id)) : choiceOf(it_(id)))).toEqual([
      "3 2 2", "dominant", "D Major", "2 3 2", "m7", "A Minor", "2 2 3", "half-dim", "F♯ Dim",
    ]);
  });
  it("exercises 3 and 4", () => {
    expect(ch.steps[2].sheet.map((id) => names(it_(id)))).toEqual(["C", "G", "F", "D", "B♭", "A"]);
    expect(ch.steps[3].sheet.map((id) => (it_(id).answer.kind === "notes" ? names(it_(id)) : choiceOf(it_(id))))).toEqual(["G B♭ D F", "Gm7", "C E G B♭", "C7"]);
  });
  it("X1, X2, X4", () => {
    expect(["deg:E♭:5", "deg:E♭:7", "deg:A:3", "deg:A:7"].map((id) => it_(id).answerText)).toEqual([
      "B♭ D F A♭ (B♭7, V7)", "D F A♭ C (Dø7, viiø7)", "C♯ E G♯ B (C♯m7, iii7)", "G♯ B D F♯ (G♯ø7, viiø7)",
    ]);
    expect(names(it_("share:F"))).toBe("E G B♭");
    expect(names(it_("share:D"))).toBe("C♯ E G");
    expect(seqOf(it_("chain:G"))).toBe("Gmaj7 Cmaj7 F♯ø7 Bm7 Em7 Am7 D7 Gmaj7");
  });
  it("skills, set A", () => {
    expect(seqOf(it_("pattern:q:up"))).toBe("maj7 m7 m7 maj7 dominant m7 half-dim");
    expect(seqOf(it_("num::A"))).toBe("Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7");
    expect(["E-G-B-D", "C-E-G-B♭", "B-D-F-A", "G-B-D-F♯"].map((n) => choiceOf(it_(`qual:${n}`)))).toEqual(["m7", "dominant", "half-dim", "maj7"]);
    expect(["dname:G:2", "dname:F:5", "dname:C:7", "dname:D:4"].map((id) => choiceOf(it_(id)))).toEqual(["Am7", "C7", "Bø7", "Gmaj7"]);
    expect(["G", "D", "A", "C"].map((r) => names(it_(`home:${r}`)))).toEqual(["C", "G", "D", "F"]);
    expect(ch.skills.A.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)))).toEqual(["Dominant", "Not dominant", "Not dominant", "Dominant", "Not dominant", "Dominant"]);
  });
  it("skills, set B", () => {
    expect(seqOf(it_("pattern:t:down"))).toBe("Dim Minor Major Major Minor Minor Major");
    expect(seqOf(it_("num::B"))).toBe("V7 ii7 viiø7 Imaj7 IVmaj7 vi7 iii7");
    expect(["D-F-A-C", "E-G♯-B-D", "C♯-E-G-B", "E♭-G-B♭-D"].map((n) => choiceOf(it_(`qual:${n}`)))).toEqual(["m7", "dominant", "half-dim", "maj7"]);
    expect([1, 2, 3, 4, 5, 6, 7].map((d) => it_(`deg:F:${d}`).answerText!.split("(")[1].split(",")[0])).toEqual(["Fmaj7", "Gm7", "Am7", "B♭maj7", "C7", "Dm7", "Eø7"]);
    expect(["dname:F:2", "dname:G:5", "dname:G:7", "dname:C:6"].map((id) => choiceOf(it_(id)))).toEqual(["Gm7", "D7", "F♯ø7", "Am7"]);
    expect(["F", "E", "B♭", "B"].map((r) => names(it_(`home:${r}`)))).toEqual(["B♭", "A", "E♭", "E"]);
    expect(ch.skills.B.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)))).toEqual(["Not dominant", "Dominant", "Not dominant", "Dominant", "Not dominant", "Not dominant"]);
  });
});

describe("T10 Harmonic Function, against the key (page 24)", () => {
  const ch = chapterOf("book-t10")!;
  const it_ = (id: string) => ch.item(id);
  it("exercise 1: families, jobs, stand-ins", () => {
    expect(["C", "Em", "Am", "Dm", "F", "G", "Bdim"].map((n) => choiceOf(it_(`fam:${n}`)))).toEqual(["Tonic", "Tonic", "Tonic", "Subdominant", "Subdominant", "Dominant", "Dominant"]);
    expect(["Tonic", "Subdominant", "Dominant"].map((f) => choiceOf(it_(`job:${f}`)))).toEqual(["home", "away", "lean"]);
    expect(check(it_("standin:C:I"), { kind: "choice", value: "Am" }).ok).toBe(true);
    expect(check(it_("standin:C:I"), { kind: "choice", value: "Em" }).ok).toBe(true);
    expect(choiceOf(it_("standin:C:IV"))).toBe("Dm");
  });
  it("exercise 2: the twelve bars", () => {
    expect(seqOf(it_("bars"))).toBe("C7 C7 C7 C7 F7 F7 C7 C7 G7 F7 C7 G7");
    expect(seqOf(it_("barjobs"))).toBe("home home home home away away home home lean away home lean");
    expect(numberOf(it_("turn"))).toBe(12);
  });
  it("exercise 3: shells", () => {
    expect(["F7", "G7", "Dm7"].map((c) => `${names(it_(`shell:${c}`))} ${numberOf(it_(`gap:${c}`))}`)).toEqual(["A E♭ 5", "B F 5", "F C 6"]);
    expect(choiceOf(it_("tritones"))).toBe("C7, F7 and G7");
  });
  it("exercise 4: two fingers, one step", () => {
    expect(["move:C7:F7", "move:F7:C7", "move:C7:G7", "move:G7:C7", "move:G7:Cmaj7"].map((id) => names(it_(id)))).toEqual(["E♭ A", "B♭ E", "F B", "B♭ E", "B E"]);
    expect(names(it_("lean:G7"))).toBe("B F");
  });
  it("X1, X2, X3", () => {
    expect(ch.steps[4].sheet.map((id) => names(it_(id)))).toEqual(["E G", "F A", "B D", "B D F"]);
    expect(["shell:F7", "shell:B♭7", "shell:C7"].map((id) => names(it_(id)))).toEqual(["A E♭", "D A♭", "E B♭"]);
    expect(["home", "away", "lean"].map((j) => choiceOf(it_(`fjob:${j}`)))).toEqual(["F7", "B♭7", "C7"]);
    expect(ch.steps[6].sheet.map((id) => names(it_(id)))).toEqual(["C B", "F E", "F E", "B♭ A"]);
  });
  it("skills, set A and B", () => {
    expect(ch.skills.A.filter((id) => id.startsWith("famn:")).map((id) => choiceOf(it_(id)))).toEqual(["Tonic", "Dominant", "Subdominant", "Tonic", "Dominant", "Subdominant", "Tonic"]);
    expect(["standin:G:I", "standin:G:IV"].map((id) => choiceOf(it_(id)))).toEqual(["Em", "Am"]);
    expect(seqOf(it_("bars:B"))).toBe("G7 F7 G7 C7 F7 C7 C7 C7 C7 F7 C7 C7");
    expect(["C7", "F7", "G7", "Dm7", "Cmaj7"].map((c) => names(it_(`shell:${c}`)))).toEqual(["E B♭", "A E♭", "B F", "F C", "E B"]);
    expect(names(it_("move:G7:F7"))).toBe("A E♭");
    expect(names(it_("lean:D7"))).toBe("F♯ C");
    expect(seqOf(it_("bars:jazz"))).toBe("C7 C7 C7 C7 F7 F7 C7 C7 Dm7 G7 C7 G7");
    expect(ch.skills.A.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)))).toEqual(["home", "away", "lean", "home", "lean", "away"]);
    expect(ch.skills.B.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)))).toEqual(["lean", "home", "away", "away", "lean", "home"]);
  });
});

describe("T14 Pentatonic and Blues Scales, against the key (page 26)", () => {
  const ch = chapterOf("book-t14")!;
  const it_ = (id: string) => ch.item(id);
  it("exercises 1 and 2", () => {
    expect(ch.steps[0].sheet.map((id) => names(it_(id)))).toEqual(["G A B D E G", "E G A B D E", "F G A C D F", "D F G A C D", "D E F♯ A B D", "B D E F♯ A B"]);
    expect(ch.steps[1].sheet.map((id) => names(it_(id)))).toEqual([
      "E G A B D E", "E G A B♭ B D E", "B♭",
      "D F G A C D", "D F G A♭ A C D", "A♭",
      "G B♭ C D F G", "G B♭ C D♭ D F G", "D♭",
    ]);
  });
  it("exercises 3 and 4", () => {
    expect(ch.steps[2].sheet.map((id) => choiceOf(it_(id)))).toEqual(["major pentatonic", "minor pentatonic", "blues", "major pentatonic", "blues", "minor pentatonic"]);
    expect(names(it_("black:maj"))).toBe("G♭ A♭ B♭ D♭ E♭ G♭");
    expect(names(it_("black:min"))).toBe("E♭ G♭ A♭ B♭ D♭ E♭");
    expect(check(it_("black:maj"), notes("F♯ G♯ A♯ C♯ D♯ F♯")).ok).toBe(true);
  });
  it("X1, X3, X4", () => {
    expect(names(it_("mblues:F"))).toBe("F G A♭ A C D F");
    expect(names(it_("mblues:G"))).toBe("G A B♭ B D E G");
    expect(choiceOf(it_("rub"))).toBe("F");
    expect(names(it_("riff:A"))).toBe("A C D A C E♭ D A C D C A");
    expect(names(it_("riff:E"))).toBe("E G A E G B♭ A E G A G E");
  });
  it("skills", () => {
    expect(["C", "G", "F"].map((k) => names(it_(`mpent:${k}`)))).toEqual(["C D E G A C", "G A B D E G", "F G A C D F"]);
    expect(["A", "E", "D"].map((h) => it_(`twinof:${h}`).answerText)).toEqual(["C major", "G major", "F major"]);
    expect(["A", "C", "G"].map((h) => names(it_(`blue:${h}`)))).toEqual(["E♭", "G♭", "D♭"]);
    expect(ch.skills.A.filter((id) => id.startsWith("hearscale:")).map((id) => choiceOf(it_(id)))).toEqual(["major pentatonic", "blues", "minor pentatonic"]);
    expect(ch.skills.B.filter((id) => id.startsWith("hearscale:")).map((id) => choiceOf(it_(id)))).toEqual(["blues", "major pentatonic", "minor pentatonic"]);
  });
});

describe("TE2 Left-Hand Patterns from a Chart, against the key (page 28)", () => {
  const ch = chapterOf("book-te2")!;
  const it_ = (id: string) => ch.item(id);
  it("exercises 1 to 4", () => {
    expect(ch.steps[0].sheet.map((id) => it_(id).answerText)).toEqual([
      "root G, fifth D, chord G B D", "root F, fifth C, chord F A C", "root A, fifth E, chord A C E", "root D, fifth A, chord D F A", "root G, fifth D, chord G B D F",
    ]);
    expect(ch.steps[1].sheet.map((id) => names(it_(id)))).toEqual(["A C E A E C E A", "F A C F C A C F", "G B D G D B D G"]);
    expect(ch.steps[2].sheet.map((id) => choiceOf(it_(id)))).toEqual(["Waltz bass", "Stride", "Broken chord", "Boogie", "Root and fifth", "Root"]);
    expect(["boogie:F", "boogie:G"].map((id) => names(it_(id)))).toEqual(["F A C D E♭ D C A", "G B D E F E D B"]);
  });
  it("X3 and X4", () => {
    expect(["stay:F", "stay:G"].map((id) => names(it_(id)))).toEqual(["C F A", "B D G"]);
    expect(["chord:G", "chord:Em", "chord:C", "chord:D"].map((id) => names(it_(id)))).toEqual(["G B D", "E G B", "C E G", "D F♯ A"]);
    expect(["boogie:G", "boogie:C", "boogie:D7"].map((id) => names(it_(id)))).toEqual(["G B D E F E D B", "C E G A B♭ A G E", "D F♯ A B C B A F♯"]);
  });
  it("skills", () => {
    expect(["D", "A", "Em", "Bm", "C7", "F7"].map((s) => names(it_(`sym:${s}`)).split(" ").slice(2).join(" "))).toEqual(["D F♯ A", "A C♯ E", "E G B", "B D F♯", "C E G B♭", "F A C E♭"]);
    expect(names(it_("rf:C-Am-F-G"))).toBe("C G A E F C G D");
    expect(names(it_("broken:C-Am-F-G"))).toBe("C G E G A E C E F C A C G D B D");
    expect(ch.skills.A.filter((id) => id.startsWith("hear:")).map((id) => choiceOf(it_(id)))).toEqual(["Major", "Minor", "Dominant 7", "Major", "Minor", "Dominant 7"]);
  });
});
