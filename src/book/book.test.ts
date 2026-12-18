import { describe, expect, it } from "vitest";
import { BOOK, CHAPTERS, chapterOf } from "./index";
import { check, chapterStages, roundItems, type BookItem, type Chapter, type Given } from "./model";
import { noteName, parseNote, pc } from "../music/triads";
import { seededRng } from "../games/scoring";
import { gameInfo, itemLabel } from "../games/registry";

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
