import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ItemStat } from "./types";
import type { TriadsResult } from "./TriadsRound";
import { addStat } from "./scoring";
import { answerText, check, roundItems, type BookItem, type Chapter, type Given, type Show, type Verdict } from "../book/model";
import { keyNames, mod12, noteName, pc, sameNote, type Spelled } from "../music/triads";
import { LETTERS, type Letter } from "../music/pitch";
import { cue, playNotes } from "../music/audio";
import { Piano, type KeyMark } from "../components/Piano";
import { Staff } from "../components/Staff";
import { Icon, MusicLabel } from "../components/ui";

type Slot = Spelled | null;

interface Tally {
  correct: number;
  second: number;
  asked: number;
  streak: number;
  bestStreak: number;
  items: Record<string, ItemStat>;
  missed: string[];
  totalMs: number;
}

const EMPTY: Tally = { correct: 0, second: 0, asked: 0, streak: 0, bestStreak: 0, items: {}, missed: [], totalMs: 0 };

/** The keyboard for writing notes on keys, when the question does not draw its own. */
const NOTE_KEYS_START = 60;

function slotsFor(item: BookItem): number {
  const a = item.answer;
  return a.kind === "notes" ? a.notes.length : a.kind === "seq" ? a.right.length : 0;
}

/** The sound of the right answer, when the item gives none: its notes, from middle C up. */
function soundOf(item: BookItem): number[] {
  if (item.sound) return item.sound;
  const a = item.answer;
  if (a.kind === "notes") {
    let last = 59;
    return a.notes.map((n) => {
      let m = 60 + pc(n);
      while (m <= last && a.notes.length > 1) m += 12;
      last = m;
      return m;
    });
  }
  if (a.kind === "key") return a.midis?.length ? [a.midis[0]] : [60 + (a.pcs?.[0] ?? 0)];
  return [];
}

export function BookRound({
  chapter,
  stage,
  variant,
  input = "pad",
  history,
  onFinish,
  onQuit,
}: {
  chapter: Chapter;
  stage: number;
  variant: string;
  /** Write notes with letter buttons, or on piano keys. */
  input?: "pad" | "piano";
  history: Record<string, ItemStat>;
  onFinish: (r: TriadsResult) => void;
  onQuit: () => void;
}) {
  const items = useMemo(() => roundItems(chapter, stage, variant, history), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [idx, setIdx] = useState(0);
  const item = useMemo(() => chapter.item(items[idx]), [chapter, items, idx]);
  const [tries, setTries] = useState(0);
  const [verdict, setVerdict] = useState<(Verdict & { final: boolean }) | null>(null);
  const [tally, setTally] = useState<Tally>(EMPTY);
  const t = useRef(tally);
  t.current = tally;
  const started = useRef(new Date());
  const itemStart = useRef(performance.now());
  const pending = useRef<number | undefined>(undefined);

  const n = slotsFor(item);
  const [slots, setSlots] = useState<Slot[]>(() => Array(n).fill(null));
  const [seq, setSeq] = useState<(string | null)[]>(() => Array(n).fill(null));
  const [cursor, setCursor] = useState(0);
  const [lastEdited, setLastEdited] = useState<number | null>(null);
  const [slotKeys, setSlotKeys] = useState<(number | null)[]>(() => Array(n).fill(null));
  const [tapped, setTapped] = useState<number | null>(null);

  const a = item.answer;
  const final = !!verdict?.final;
  // A question that draws its own keyboard is answered with letters, so the keys don't give the name away.
  const usePiano = input === "piano" && a.kind === "notes" && !item.show?.keys;

  useEffect(() => () => window.clearTimeout(pending.current), []);

  // Each question starts at the top, so the prompt is never under the header.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [idx]);

  // A sound question plays when it opens.
  const timers = useRef<number[]>([]);
  const playShow = useCallback((p: NonNullable<Show["play"]>) => {
    timers.current.forEach((x) => window.clearTimeout(x));
    timers.current = [];
    if (p.chords) {
      const gap = (p.stagger ?? 0.9) * 1000;
      p.chords.forEach((c, i) => timers.current.push(window.setTimeout(() => playNotes(c, { stagger: 0, duration: 0.85 }), i * gap)));
    } else if (p.midis) playNotes(p.midis, { stagger: p.stagger ?? 0.5, duration: 0.9 });
  }, []);
  useEffect(() => {
    const p = item.show?.play;
    if (!p) return;
    const id = window.setTimeout(() => playShow(p), 350);
    return () => {
      window.clearTimeout(id);
      timers.current.forEach((x) => window.clearTimeout(x));
    };
  }, [item, playShow]);

  const resetInputs = (it: BookItem) => {
    const k = slotsFor(it);
    setSlots(Array(k).fill(null));
    setSeq(Array(k).fill(null));
    setSlotKeys(Array(k).fill(null));
    setCursor(0);
    setLastEdited(null);
    setTapped(null);
  };

  const finish = useCallback(
    (tl: Tally) => {
      onFinish({
        score: 0,
        correct: tl.correct,
        attempts: tl.asked,
        bestStreak: tl.bestStreak,
        avgMs: tl.asked ? Math.round(tl.totalMs / tl.asked) : 0,
        items: tl.items,
        durationMs: Date.now() - started.current.getTime(),
        startedAt: started.current.toISOString(),
        second: tl.second,
        missed: tl.missed,
      });
    },
    [onFinish],
  );

  const next = useCallback(() => {
    window.clearTimeout(pending.current);
    if (idx + 1 >= items.length) {
      finish(t.current);
      return;
    }
    setIdx(idx + 1);
    setTries(0);
    setVerdict(null);
    resetInputs(chapter.item(items[idx + 1]));
    itemStart.current = performance.now();
  }, [idx, items, chapter, finish]);

  const record = (firstTry: boolean, secondTry: boolean) => {
    const ms = performance.now() - itemStart.current;
    setTally((x) => {
      const streak = firstTry ? x.streak + 1 : 0;
      return {
        correct: x.correct + (firstTry ? 1 : 0),
        second: x.second + (secondTry ? 1 : 0),
        asked: x.asked + 1,
        streak,
        bestStreak: Math.max(x.bestStreak, streak),
        items: addStat(x.items, items[idx], firstTry, ms),
        missed: firstTry || secondTry ? x.missed : [...x.missed, items[idx]],
        totalMs: x.totalMs + ms,
      };
    });
  };

  const submit = (given: Given | null) => {
    if (verdict?.ok || verdict?.final) return;
    const v: Verdict = given ? check(item, given) : { ok: false, why: "" };
    const sound = soundOf(item);
    if (v.ok) {
      cue("good");
      if (sound.length) window.setTimeout(() => playNotes(sound, { stagger: sound.length > 3 ? 0.18 : 0.3, duration: 0.8 }), 180);
      record(tries === 0, tries === 1);
      setVerdict({ ...v, final: true });
      pending.current = window.setTimeout(next, 1400);
      return;
    }
    cue("bad");
    if (tries === 0 && given) {
      setTries(1);
      setVerdict({ ...v, final: false });
      return;
    }
    // Second miss, or "Show me": the answer, then Next.
    record(false, false);
    setVerdict({ ...v, final: true });
    if (sound.length) window.setTimeout(() => playNotes(sound, { stagger: sound.length > 3 ? 0.18 : 0.3, duration: 0.8 }), 300);
  };

  /* ------------------------------- note slots ------------------------------- */

  const firstEmpty = (s: unknown[]) => {
    const i = s.findIndex((x) => x === null);
    return i === -1 ? s.length : i;
  };

  const putLetter = (letter: Letter) => {
    if (final || cursor >= n) return;
    const s = [...slots];
    s[cursor] = { letter, acc: 0 };
    setSlots(s);
    setSlotKeys((k) => k.map((x, i) => (i === cursor ? null : x)));
    setLastEdited(cursor);
    setCursor(firstEmpty(s));
  };

  const editedSlot = () => lastEdited ?? [...slots].map((x, i) => (x ? i : -1)).filter((i) => i >= 0).pop() ?? null;

  const putAcc = (acc: 1 | -1) => {
    if (final) return;
    const at = editedSlot();
    if (at === null || !slots[at]) return;
    const s = [...slots];
    const cur = s[at] as Spelled;
    s[at] = { letter: cur.letter, acc: cur.acc === acc ? 0 : acc };
    setSlots(s);
  };

  const back = () => {
    if (final) return;
    if (a.kind === "seq") {
      const filled = seq.map((x, i) => (x !== null ? i : -1)).filter((i) => i >= 0);
      const at = filled.pop();
      if (at === undefined) return;
      const s = [...seq];
      s[at] = null;
      setSeq(s);
      setCursor(firstEmpty(s));
      return;
    }
    const at = editedSlot();
    if (at === null) return;
    const s = [...slots];
    s[at] = null;
    setSlots(s);
    setSlotKeys((k) => k.map((x, i) => (i === at ? null : x)));
    setCursor(at);
    const filled = s.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
    setLastEdited(filled.length ? filled[filled.length - 1] : null);
  };

  /**
   * A key puts its plain name in the open space (a black key: its sharp).
   * "Other name" turns the last note into the same key's other name: F♯ to G♭.
   * A tap always writes a new note, so a tune can repeat a note (G G D D).
   */
  const tapNoteKey = (m: number) => {
    if (final) return;
    const names = keyNames(m);
    const s = [...slots];
    const k = [...slotKeys];
    if (cursor >= n) return;
    s[cursor] = names[0];
    k[cursor] = m;
    setSlots(s);
    setSlotKeys(k);
    setLastEdited(cursor);
    setCursor(firstEmpty(s));
  };

  const otherAt = editedSlot();
  const otherNames = otherAt !== null && slots[otherAt] ? keyNames(60 + pc(slots[otherAt] as Spelled)) : [];
  const otherName = () => {
    if (final || otherAt === null || !slots[otherAt] || otherNames.length < 2) return;
    const s = [...slots];
    const cur = otherNames.findIndex((x) => sameNote(x, s[otherAt] as Spelled));
    s[otherAt] = otherNames[(cur + 1) % otherNames.length];
    setSlots(s);
  };

  const putToken = (tok: string) => {
    if (final || cursor >= n) return;
    const s = [...seq];
    s[cursor] = tok;
    setSeq(s);
    setCursor(firstEmpty(s));
  };

  const ready = a.kind === "notes" ? slots.every(Boolean) : a.kind === "seq" ? seq.every((x) => x !== null) : false;
  const checkNow = () => {
    if (!ready) return;
    if (a.kind === "notes") submit({ kind: "notes", notes: slots as Spelled[] });
    else if (a.kind === "seq") submit({ kind: "seq", values: seq as string[] });
  };

  /* --------------------------- keyboard shortcuts --------------------------- */

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (final) next();
        else checkNow();
        return;
      }
      if (final) return;
      if (a.kind === "notes") {
        if (/^[a-g]$/i.test(e.key)) putLetter(e.key.toUpperCase() as Letter);
        else if (e.key === "#") putAcc(1);
        else if (e.key === "Backspace") back();
      } else if (a.kind === "seq") {
        if (a.tokens.includes(e.key)) putToken(e.key);
        else if (e.key === "Backspace") back();
      } else if (a.kind === "number" && /^\d$/.test(e.key) && a.to <= 9) {
        const v = Number(e.key);
        if (v >= (a.from ?? 0) && v <= a.to) submit({ kind: "number", n: v });
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  /* --------------------------------- render --------------------------------- */

  const show = item.show;
  const keys = show?.keys;

  // The question's keyboard: its own marks; after an answer, the key tapped and, at the end, the right one.
  const questionMarks: Record<number, KeyMark> = { ...(keys?.marks ?? {}) };
  if (keys && a.kind === "key") {
    const lo = keys.start;
    const hi = keys.start + 12 * (keys.octaves ?? 1) + (keys.closeTop ? 1 : 0);
    if (tapped !== null && verdict && !verdict.ok) questionMarks[tapped] = "bad";
    if (final && verdict && !verdict.ok)
      for (let m = lo; m < hi; m++) if ((a.midis ?? []).includes(m) || (a.pcs ?? []).includes(mod12(m))) questionMarks[m] = "good";
    if (verdict?.ok && tapped !== null) questionMarks[tapped] = "good";
  }

  // Notes written on keys: each tapped key marked; after the second miss, the right keys.
  const noteMarks: Record<number, KeyMark> = {};
  if (usePiano && a.kind === "notes") {
    if (final && verdict && !verdict.ok) a.notes.forEach((x) => (noteMarks[NOTE_KEYS_START + pc(x)] = "good"));
    else slotKeys.forEach((m) => m !== null && (noteMarks[m] = "pick"));
  }

  const slotLabels = a.kind === "notes" || a.kind === "seq" ? (a.labels ?? Array.from({ length: n }, (_, i) => (n === 1 ? "Answer" : String(i + 1)))) : [];
  // Long answers (a scale, a tune) go in one row; the wheel's eleven stops in two.
  const slotCols = a.kind === "notes" && a.cols ? `repeat(${a.cols}, minmax(0, 60px))` : n === 1 ? "minmax(0, 220px)" : n > 8 ? "repeat(6, minmax(0, 60px))" : `repeat(${n}, minmax(0, ${n > 4 ? 46 : 92}px))`;

  const numbers = a.kind === "number" ? Array.from({ length: a.to - (a.from ?? 0) + 1 }, (_, i) => (a.from ?? 0) + i) : [];

  return (
    <div className="play triads-play book-play">
      <div className="hud">
        <div>
          <div className="label">Right first time</div>
          <div className="score num" aria-live="polite">
            {tally.correct}
            <small> of {tally.asked}</small>
          </div>
        </div>
        <div>
          <div className="label">In a row</div>
          <div className="score num">{tally.streak}</div>
        </div>
        <div className="row">
          <div style={{ textAlign: "right" }}>
            <div className="label">Question</div>
            <div className="score num">
              {idx + 1}/{items.length}
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" type="button" onClick={tally.asked ? () => finish(t.current) : onQuit} aria-label="End game">
            <Icon name="close" />
          </button>
        </div>
      </div>
      <div className="timer">
        <span style={{ width: `${(idx / items.length) * 100}%` }} />
      </div>

      <div className="card stage triads-stage" key={idx}>
        <div className="triads-prompt note-enter">
          <MusicLabel text={item.prompt} />
        </div>
        {item.help && (
          <div className="small muted">
            <MusicLabel text={item.help} />
          </div>
        )}

        {show?.staff && (
          <div className={`book-staff note-enter ${show.staff.clef === "grand" ? "grand" : ""}`}>
            <Staff spec={show.staff} state={verdict ? (verdict.ok ? "correct" : final ? "wrong" : undefined) : undefined} />
          </div>
        )}

        {show?.play && (
          <button className="btn btn-sm" type="button" onClick={() => playShow(show.play!)}>
            <Icon name="play" size={16} /> Play it again
          </button>
        )}

        {(a.kind === "notes" || a.kind === "seq") && (
          <div className={`slots ${n === 1 ? "single" : ""} ${n > 4 ? "many" : ""} ${a.kind === "notes" && a.cols ? "rows" : ""}`} role="group" aria-label="Your answer" style={{ gridTemplateColumns: slotCols }}>
            {Array.from({ length: n }, (_, i) => {
              const v = a.kind === "notes" ? (slots[i] ? noteName(slots[i] as Spelled) : "") : (seq[i] ?? "");
              return (
                <button
                  key={i}
                  type="button"
                  className={`slot ${cursor === i && !final ? "on" : ""}`}
                  onClick={() => !final && setCursor(i)}
                  aria-label={`${slotLabels[i]}: ${v || "empty"}`}
                >
                  <span className="slot-label">
                    <MusicLabel text={slotLabels[i] ?? ""} />
                  </span>
                  <span className="slot-note">{v ? <MusicLabel text={v} /> : "\u00a0"}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className={`feedback ${verdict ? (verdict.ok ? "good" : "bad") : "idle"}`} aria-live="polite">
        {!verdict && (
          <span>
            <MusicLabel text={idleLine(item, usePiano)} />
          </span>
        )}
        {verdict?.ok && (
          <span>
            <Icon name="check" size={20} /> Right{tries ? " the second time" : ""}: <MusicLabel text={answerText(item)} />
          </span>
        )}
        {verdict && !verdict.ok && (
          <span className="stack-sm" style={{ alignItems: "center" }}>
            {verdict.why && (
              <span>
                <MusicLabel text={verdict.why} />
              </span>
            )}
            {final ? (
              <>
                <span>
                  It's{" "}
                  <b>
                    <MusicLabel text={answerText(item)} />
                  </b>
                  .
                </span>
                <button className="btn btn-primary btn-sm" type="button" onClick={next} autoFocus>
                  Next
                </button>
              </>
            ) : (
              <span className="small">{a.kind === "notes" || a.kind === "seq" ? "Fix it and check again." : "Try again."}</span>
            )}
          </span>
        )}
      </div>

      {keys && (
        <Piano
          startC={keys.start}
          maxOctaves={keys.octaves ?? 1}
          octaves={keys.octaves}
          closeTop={keys.closeTop}
          labels={keys.labels ?? true}
          dots={keys.dots}
          marks={questionMarks}
          disabled={final || a.kind !== "key"}
          onKey={(m) => {
            if (final || a.kind !== "key") return;
            setTapped(m);
            submit({ kind: "key", midi: m });
          }}
        />
      )}

      {!keys && a.kind === "key" && (
        <Piano
          startC={60}
          maxOctaves={1}
          marks={final && verdict && !verdict.ok ? Object.fromEntries(soundOf(item).map((m) => [m, "good" as KeyMark])) : tapped !== null && verdict ? { [tapped]: verdict.ok ? "good" : "bad" } : {}}
          disabled={final}
          onKey={(m) => {
            setTapped(m);
            submit({ kind: "key", midi: m });
          }}
        />
      )}

      {usePiano && (
        <div className="stack-sm">
          <Piano startC={NOTE_KEYS_START} maxOctaves={2} marks={noteMarks} disabled={final} onKey={tapNoteKey} short />
          <div className="btn-row">
            <button className="btn" type="button" disabled={final} onClick={back}>
              Back
            </button>
            <button className="btn" type="button" disabled={final || otherNames.length < 2} onClick={otherName}>
              Other name
            </button>
            {!final && (
              <button className="btn btn-primary" type="button" style={{ flex: 1 }} disabled={!ready} onClick={checkNow}>
                {tries ? "Check again" : "Check"}
              </button>
            )}
          </div>
        </div>
      )}

      {a.kind === "notes" && !usePiano && (
        <div className="stack-sm">
          <div className="answers letters">
            {LETTERS.map((L) => (
              <button key={L} type="button" className="answer" disabled={final} onClick={() => putLetter(L)}>
                {L}
              </button>
            ))}
          </div>
          <div className="answers three">
            <button type="button" className="answer" disabled={final} onClick={() => putAcc(1)} aria-label="sharp">
              <MusicLabel text="♯" />
            </button>
            <button type="button" className="answer" disabled={final} onClick={() => putAcc(-1)} aria-label="flat">
              <MusicLabel text="♭" />
            </button>
            <button type="button" className="answer token-back" disabled={final} onClick={back}>
              Back
            </button>
          </div>
          {!final && (
            <button className="btn btn-primary btn-block" type="button" disabled={!ready} onClick={checkNow}>
              {tries ? "Check again" : "Check"}
            </button>
          )}
        </div>
      )}

      {a.kind === "seq" && (
        <div className="stack-sm">
          <div className={`answers tokens ${a.tokens.some((t) => t.length > 4) ? "wide" : ""}`}>
            {a.tokens.map((tok) => (
              <button key={tok} type="button" className="answer" disabled={final} onClick={() => putToken(tok)}>
                <MusicLabel text={tok} />
              </button>
            ))}
            <button type="button" className="answer token-back" disabled={final} onClick={back}>
              Back
            </button>
          </div>
          {!final && (
            <button className="btn btn-primary btn-block" type="button" disabled={!ready} onClick={checkNow}>
              {tries ? "Check again" : "Check"}
            </button>
          )}
        </div>
      )}

      {a.kind === "number" && (
        <div className="answers" style={{ gridTemplateColumns: `repeat(${numbers.length <= 7 ? numbers.length : numbers.length === 8 ? 4 : 6}, 1fr)` }}>
          {numbers.map((v) => (
            <button key={v} type="button" className="answer" disabled={final} data-state={final && v === a.n ? "good" : undefined} onClick={() => submit({ kind: "number", n: v })}>
              {v}
            </button>
          ))}
        </div>
      )}

      {a.kind === "choice" && (
        <div className={`answers choices-book ${(a.cols ?? 2) === 3 ? "three" : ""}`}>
          {a.options.map((o) => (
            <button key={o} type="button" className="answer" disabled={final} data-state={final && a.right.includes(o) ? "good" : undefined} onClick={() => submit({ kind: "choice", value: o })}>
              <MusicLabel text={o} />
            </button>
          ))}
        </div>
      )}

      {!final && (
        <button className="btn btn-ghost btn-sm" type="button" onClick={() => submit(null)} style={{ alignSelf: "center" }}>
          Show me
        </button>
      )}
    </div>
  );
}

function idleLine(item: BookItem, piano: boolean): string {
  const a = item.answer;
  switch (a.kind) {
    case "notes":
      if (piano) return a.notes.length > 1 ? "Tap each note's key in order. Other name turns F♯ into G♭." : "Tap the key. Other name turns F♯ into G♭.";
      return "Tap a letter; ♯ or ♭ changes the last one.";
    case "number":
      return "Tap the number.";
    case "choice":
      return "Choose one.";
    case "seq":
      return "Fill each space in order.";
    case "key":
      return "Tap the key.";
  }
}
