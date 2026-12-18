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
