import { describe, expect, it } from "vitest";
import { keyNames, keysBetween, namesOf, neighbour, parseNote, parseNotes, qualityOf, triad, triadMidis, type Quality } from "./triads";
import { check, NEW_POOLS, parseItem, roundItems, SHEET_ITEMS, answerText, type TriadKind } from "../games/triads";
import { seededRng } from "../games/scoring";

const N = parseNote;

describe("triads, every other letter", () => {
  it("spells major and minor on the white-key roots", () => {
    const cases: [string, Quality, string][] = [
      ["C", "maj", "C E G"],
      ["C", "min", "C E♭ G"],
      ["D", "maj", "D F♯ A"],
      ["D", "min", "D F A"],
      ["E", "maj", "E G♯ B"],
      ["F", "min", "F A♭ C"],
      ["G", "min", "G B♭ D"],
      ["A", "maj", "A C♯ E"],
      ["B", "maj", "B D♯ F♯"],
    ];
    for (const [r, q, want] of cases) expect(namesOf(triad(N(r), q))).toBe(want);
  });

  it("keeps the letter pattern on black-key roots", () => {
    expect(namesOf(triad(N("Db"), "maj"))).toBe("D♭ F A♭");
    expect(namesOf(triad(N("Eb"), "min"))).toBe("E♭ G♭ B♭");
    expect(namesOf(triad(N("F#"), "min"))).toBe("F♯ A C♯");
    expect(namesOf(triad(N("Ab"), "maj"))).toBe("A♭ C E♭");
    expect(namesOf(triad(N("Db"), "min"))).toBe("D♭ F♭ A♭");
  });

  it("spells diminished and augmented", () => {
    expect(namesOf(triad(N("C"), "dim"))).toBe("C E♭ G♭");
    expect(namesOf(triad(N("C"), "aug"))).toBe("C E G♯");
  });

  it("counts the keys in between, black keys too", () => {
    const pairs: [string, string, number][] = [
      ["C", "E", 3],
      ["E", "G", 2],
      ["D", "F", 2],
      ["F", "A", 3],
      ["G", "B", 3],
      ["A", "C", 2],
    ];
    for (const [a, b, n] of pairs) expect(keysBetween(N(a), N(b))).toBe(n);
  });

  it("names the four kinds from the counts", () => {
    expect(qualityOf(parseNotes("D F A"))).toBe("min");
    expect(qualityOf(parseNotes("G B D"))).toBe("maj");
    expect(qualityOf(parseNotes("C Eb Gb"))).toBe("dim");
    expect(qualityOf(parseNotes("C E G#"))).toBe("aug");
  });

  it("finds the one-note neighbours of a major chord", () => {
    const g = N("G");
    expect(namesOf(neighbour(g, "3down").notes)).toBe("G B♭ D");
    expect(namesOf(neighbour(g, "5up").notes)).toBe("E G B");
    expect(namesOf(neighbour(g, "1down").notes)).toBe("B D F♯");
    const c = N("C");
    expect([neighbour(c, "3down"), neighbour(c, "5up"), neighbour(c, "1down")].map((n) => `${n.root.letter}${n.quality}`)).toEqual(["Cmin", "Amin", "Emin"]);
  });

  it("places root position on the keys", () => {
    expect(triadMidis(N("D"), "maj", 60)).toEqual([62, 66, 69]);
  });
});

describe("marking notes on piano keys", () => {
  const names = (m: number) => namesOf(keyNames(m));
  it("gives each key its plain name first, then its other name", () => {
    expect(names(62)).toBe("D");
    expect(names(66)).toBe("F♯ G♭");
    expect(names(61)).toBe("C♯ D♭");
    expect(names(64)).toBe("E F♭");
    expect(names(60)).toBe("C B♯");
    expect(names(65)).toBe("F E♯");
    expect(names(71)).toBe("B C♭");
  });
  it("can reach every note of every answer, sheet and new, by tapping a key once or twice", () => {
    for (const id of [...Object.values(SHEET_ITEMS), ...Object.values(NEW_POOLS)].flat()) {
      const item = parseItem(id);
      if (item.kind !== "build" && item.kind !== "spell") continue;
      const notes = triad(item.root, item.q);
      const keys = triadMidis(item.root, item.q, 60);
      notes.forEach((n, i) => expect(keyNames(keys[i]).some((k) => k.letter === n.letter && k.acc === n.acc)).toBe(true));
    }
  });
});

describe("the triads game", () => {
  it("prints the sheet's own exercises in order", () => {
    expect(SHEET_ITEMS.build).toHaveLength(10);
    expect(SHEET_ITEMS.count.map((id) => answerText(parseItem(id)))).toEqual(["3", "2", "2", "3", "3", "2"]);
    expect(SHEET_ITEMS.which.map((id) => answerText(parseItem(id)))).toEqual(["minor", "major", "minor", "diminished", "augmented", "minor"]);
    expect(SHEET_ITEMS.spell.map((id) => answerText(parseItem(id)))).toEqual(["D♭ F A♭", "E♭ G♭ B♭", "F♯ A C♯", "A♭ C E♭"]);
    expect(SHEET_ITEMS.move.map((id) => answerText(parseItem(id)))).toEqual([
      "B down to B♭: G B♭ D is G minor",
      "D up to E: E G B is E minor",
      "G down to F♯: B D F♯ is B minor",
    ]);
  });

  it("says what a miss usually means", () => {
    const dMaj = parseItem("build:D:maj");
    expect(check(dMaj, { kind: "notes", notes: parseNotes("D F# A") }).ok).toBe(true);
    expect(check(dMaj, { kind: "notes", notes: parseNotes("D F A") }).why).toMatch(/sharp or flat counts/);
    expect(check(dMaj, { kind: "notes", notes: parseNotes("D Gb A") }).why).toMatch(/skips a letter/);
    const count = parseItem("count:C:E");
    expect(check(count, { kind: "number", n: 3 }).ok).toBe(true);
    expect(check(count, { kind: "number", n: 4 }).why).toMatch(/not the key you land on/);
    const dim = parseItem("which:C:dim");
    expect(check(dim, { kind: "quality", q: "aug" }).why).toMatch(/swapped/);
    const colour = parseItem("colour:D:maj");
    expect(check(colour, { kind: "keys", green: [62], red: [66, 69] }).ok).toBe(true);
    expect(check(colour, { kind: "keys", green: [62], red: [65, 69] }).why).toMatch(/Count 3 keys in between/);
    const move = parseItem("move:G:3down");
    expect(check(move, { kind: "chord", root: N("G"), q: "min" }).ok).toBe(true);
    expect(check(move, { kind: "chord", root: N("Bb"), q: "maj" }).why).toMatch(/keeps two notes/);
  });

  it("never repeats a new one within a round, and every pool is clean", () => {
    for (const [kind, pool] of Object.entries(NEW_POOLS) as [TriadKind, string[]][]) {
      expect(pool.length, kind).toBeGreaterThan(5);
      for (const id of pool) expect(answerText(parseItem(id))).not.toMatch(/♯♯|♭♭/);
    }
    for (let stage = 0; stage < 7; stage++) {
      const items = roundItems(stage, "new", {}, seededRng(stage + 1));
      expect(new Set(items).size).toBe(items.length);
    }
  });

  it("leans toward what was missed", () => {
    // Everything seen and right four times, except E major, missed four times.
    const history: Record<string, [number, number, number]> = Object.fromEntries(NEW_POOLS.build.map((id) => [id, [4, 4, 4000]]));
    history["build:E:maj"] = [0, 4, 8000];
    let hits = 0;
    for (let s = 1; s <= 40; s++) if (roundItems(0, "new", history, seededRng(s)).includes("build:E:maj")) hits++;
    expect(hits).toBeGreaterThan(30);
  });
});
