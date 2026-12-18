import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ItemStat } from "./types";
import type { RoundResult } from "./FlashRound";
import { addStat } from "./scoring";
import { answerText, check, parseItem, prompt, roundItems, type TriadAnswer, type TriadItem, type Verdict } from "./triads";
import { keyNames, midiAtOrAbove, mod12, neighbour, noteName, pc, QUALITY_NAME, sameNote, triadMidis, type Quality, type Spelled } from "../music/triads";
import { LETTERS, type Letter } from "../music/pitch";
import { cue, playNotes } from "../music/audio";
import { Piano, type KeyMark } from "../components/Piano";
import { Icon, MusicLabel, Segmented } from "../components/ui";

export interface TriadsResult extends RoundResult {
  /** Right on the second try, after the hint. */
  second: number;
  /** Items still wrong after two tries, for "look at these again". */
  missed: string[];
}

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

/** The lowest of C, F or G (from middle C) that shows all of these notes inside one octave, for a phone. */
function startFor(midisFromC: (start: number) => number[]): number {
  for (const s of [60, 65, 67, 62, 64, 69, 71]) {
    const ms = midisFromC(s);
    if (ms.every((m) => m >= s && m < s + 12)) return s;
  }
  return 60;
}

function startForItem(item: TriadItem): number {
  if (item.kind === "count") {
    return startFor((s) => {
      const a = midiAtOrAbove(item.a, s);
      return [a, a + mod12(pc(item.b) - pc(item.a))];
    });
  }
  // The sheet draws its D major and D minor on a keyboard from C. Built triads get the same
  // one-octave window, so all three keys can be marked side by side on a phone.
  if (item.kind === "colour" || item.kind === "build" || item.kind === "spell") return startFor((s) => triadMidis(item.root, item.q, s));
  return 60;
}

/** MIDI notes to sound for an item's answer, so the right answer is heard as well as seen. */
function soundOf(item: TriadItem): number[] {
  if (item.kind === "count") {
    const a = midiAtOrAbove(item.a, 60);
    return [a, a + mod12(pc(item.b) - pc(item.a))];
  }
  if (item.kind === "move") {
    const n = neighbour(item.root, item.move);
    return triadMidis(n.root, n.quality, 57);
  }
  return triadMidis(item.root, item.q, item.kind === "colour" ? startForItem(item) : 60);
}

export function TriadsRound({
  stage,
  variant,
  input = "pad",
  history,
  onFinish,
  onQuit,
}: {
  stage: number;
  variant: string;
  /** Write the notes with letter buttons, or mark them on piano keys. */
  input?: "pad" | "piano";
  history: Record<string, ItemStat>;
  onFinish: (r: TriadsResult) => void;
  onQuit: () => void;
}) {
  const items = useMemo(() => roundItems(stage, variant, history), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [idx, setIdx] = useState(0);
  const item = useMemo(() => parseItem(items[idx]), [items, idx]);
  const [tries, setTries] = useState(0);
  const [verdict, setVerdict] = useState<(Verdict & { final: boolean }) | null>(null);
  const [tally, setTally] = useState<Tally>(EMPTY);
  const t = useRef(tally);
  t.current = tally;
  const started = useRef(new Date());
  const itemStart = useRef(performance.now());
  const pending = useRef<number | undefined>(undefined);

  // Answer state, cleared for each item.
  const [slots, setSlots] = useState<Slot[]>([null, null, null]);
  const [cursor, setCursor] = useState(0);
  const [lastEdited, setLastEdited] = useState<number | null>(null);
  const [marks, setMarks] = useState<Record<number, "root" | "tone">>({});
  const [pen, setPen] = useState<"root" | "tone">("root");
  const [chordQ, setChordQ] = useState<Quality | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  // Piano input: the key each note was marked on, and the key of the new chord's root.
  const [slotKeys, setSlotKeys] = useState<(number | null)[]>([null, null, null]);
  const [chosenKey, setChosenKey] = useState<number | null>(null);
  const usePiano = input === "piano";

  useEffect(() => () => window.clearTimeout(pending.current), []);

  const resetInputs = () => {
    setSlots([null, null, null]);
    setCursor(0);
    setLastEdited(null);
    setMarks({});
    setPen("root");
    setChordQ(null);
    setChosen(null);
    setSlotKeys([null, null, null]);
    setChosenKey(null);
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
    resetInputs();
    itemStart.current = performance.now();
  }, [idx, items.length, finish]);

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

  const submit = (answer: TriadAnswer | null) => {
    if (verdict?.ok || verdict?.final) return;
    const v: Verdict = answer ? check(item, answer) : { ok: false, why: "" };
    if (v.ok) {
      cue("good");
      window.setTimeout(() => playNotes(soundOf(item), { stagger: item.kind === "count" ? 0.35 : 0.12, duration: 0.9 }), 180);
      record(tries === 0, tries === 1);
      setVerdict({ ...v, final: true });
      pending.current = window.setTimeout(next, 1400);
      return;
    }
    cue("bad");
    if (tries === 0 && answer) {
      setTries(1);
      setVerdict({ ...v, final: false });
      return;
    }
    // Second miss, or "Show me": the answer, then Next.
    record(false, false);
    setVerdict({ ...v, final: true });
    if (item.kind === "colour") {
      const [r, a, b] = triadMidis(item.root, item.q, startForItem(item));
      setMarks({ [r]: "root", [a]: "tone", [b]: "tone" });
    }
    window.setTimeout(() => playNotes(soundOf(item), { stagger: 0.12, duration: 0.9 }), 300);
  };

  /* ------------------------------- note slots ------------------------------- */

  const putLetter = (letter: Letter) => {
    if (verdict?.final) return;
    const at = cursor;
    if (at < 0 || at > 2) return;
    const s = [...slots];
    s[at] = { letter, acc: 0 };
    setSlots(s);
    setSlotKeys((k) => k.map((x, i) => (i === at ? null : x)));
    setLastEdited(at);
    const nextEmpty = s.findIndex((x) => x === null);
    setCursor(nextEmpty === -1 ? 3 : nextEmpty);
  };

  const putAcc = (acc: 1 | -1) => {
    if (verdict?.final) return;
    const at = lastEdited ?? [...slots].map((x, i) => (x ? i : -1)).filter((i) => i >= 0).pop() ?? null;
    if (at === null || !slots[at]) return;
    const s = [...slots];
    const cur = s[at] as Spelled;
    s[at] = { letter: cur.letter, acc: cur.acc === acc ? 0 : acc };
    setSlots(s);
  };

  const back = () => {
    if (verdict?.final) return;
    const at = lastEdited ?? [...slots].map((x, i) => (x ? i : -1)).filter((i) => i >= 0).pop() ?? null;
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
   * Piano input. A key puts its plain name in the open slot (a black key: its sharp).
   * The same key again gives its other name: F♯ then G♭, E then F♭, C then B♯.
   */
  const tapNoteKey = (m: number) => {
    if (verdict?.final) return;
    const names = keyNames(m);
    const s = [...slots];
    const k = [...slotKeys];
    const same = k.findIndex((x) => x === m);
    if (same >= 0 && s[same]) {
      const cur = names.findIndex((n) => sameNote(n, s[same] as Spelled));
      s[same] = names[(cur + 1) % names.length];
      setSlots(s);
      setLastEdited(same);
      return;
    }
    const at = cursor;
    if (at < 0 || at > 2) return;
    s[at] = names[0];
    k[at] = m;
    setSlots(s);
    setSlotKeys(k);
    setLastEdited(at);
    const nextEmpty = s.findIndex((x) => x === null);
    setCursor(nextEmpty === -1 ? 3 : nextEmpty);
  };

  const tapRootKey = (m: number) => {
    if (verdict?.final) return;
    const names = keyNames(m);
    let n = names[0];
    if (chosenKey === m && chosen) {
      const cur = names.findIndex((x) => noteName(x) === chosen);
      n = names[(cur + 1) % names.length];
    }
    setChosenKey(m);
    setChosen(noteName(n));
  };

  /* --------------------------- keyboard shortcuts --------------------------- */

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (verdict?.final) next();
        else if (item.kind === "build" || item.kind === "spell") {
          if (slots.every(Boolean)) submit({ kind: "notes", notes: slots as Spelled[] });
        }
        return;
      }
      if (item.kind === "build" || item.kind === "spell" || item.kind === "move") {
        if (/^[a-g]$/i.test(e.key)) {
          const L = e.key.toUpperCase() as Letter;
          if (item.kind === "move") {
            setChosen(L);
            setChosenKey(null);
          } else putLetter(L);
        } else if (e.key === "#") putAcc(1);
        else if (e.key === "Backspace") back();
      } else if (item.kind === "count" && /^[0-5]$/.test(e.key)) submit({ kind: "number", n: Number(e.key) });
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  /* --------------------------------- render --------------------------------- */

  const p = prompt(item);
  const final = !!verdict?.final;
  const start = startForItem(item);

  // The keyboard for counting: the two notes marked; after a miss, the keys in between too.
  const countMarks: Record<number, KeyMark> = {};
  if (item.kind === "count") {
    const a = midiAtOrAbove(item.a, start);
    const b = a + mod12(pc(item.b) - pc(item.a));
    countMarks[a] = "tone";
    countMarks[b] = "tone";
    if (verdict && !verdict.ok) for (let m = a + 1; m < b; m++) countMarks[m] = "hint";
  }

  const needsNotes = item.kind === "build" || item.kind === "spell";
  const pianoNotes = usePiano && (needsNotes || item.kind === "move");

  // Notes marked on the piano: the root green and the 3 and 5 red, the book's colours.
  // After a second miss, the right keys instead.
  const noteMarks: Record<number, KeyMark> = {};
  if (pianoNotes) {
    if (final && verdict && !verdict.ok) {
      if (needsNotes) triadMidis(item.root, item.q, start).forEach((m, i) => (noteMarks[m] = i === 0 ? "root" : "tone"));
      if (item.kind === "move") noteMarks[midiAtOrAbove(neighbour(item.root, item.move).root, start)] = "root";
    } else if (needsNotes) slotKeys.forEach((m, i) => m !== null && (noteMarks[m] = i === 0 ? "root" : "tone"));
    else if (chosenKey !== null) noteMarks[chosenKey] = "root";
  }

  const pianoMarks: Record<number, KeyMark> = item.kind === "count" ? countMarks : pianoNotes ? noteMarks : (marks as Record<number, KeyMark>);
  // The sheet's recipes: major 1 3 5, minor 1 ♭3 5.
  const slotLabels = needsNotes && item.q === "min" ? ["1", "♭3", "5"] : ["1", "3", "5"];

  return (
    <div className="play triads-play">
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

      <div className="card stage triads-stage" key={items[idx]}>
        <div className="triads-prompt note-enter">
          <MusicLabel text={p.title} />
        </div>
        {p.help && (
          <div className="small muted">
            <MusicLabel text={p.help} />
          </div>
        )}

        {needsNotes && (
          <div className="slots" role="group" aria-label="Your answer">
            {slots.map((s, i) => (
              <button
                key={i}
                type="button"
                className={`slot ${cursor === i && !final ? "on" : ""}`}
                onClick={() => !final && setCursor(i)}
                aria-label={`The ${slotLabels[i]}: ${s ? noteName(s) : "empty"}`}
              >
                <span className="slot-label">
                  <MusicLabel text={slotLabels[i]} />
                </span>
                <span className="slot-note">{s ? <MusicLabel text={noteName(s)} /> : "\u00a0"}</span>
              </button>
            ))}
          </div>
        )}

        {item.kind === "move" && (
          <div className="slots single" aria-live="polite">
            <span className="slot on">
              <span className="slot-label">New chord</span>
              <span className="slot-note">{chosen ? <MusicLabel text={`${chosen} ${chordQ ? QUALITY_NAME[chordQ] : ""}`} /> : "\u00a0"}</span>
            </span>
          </div>
        )}

        {item.kind === "colour" && (
          <Segmented
            label="Colour"
            value={pen}
            options={[
              { id: "root", label: <span className="pen pen-root">Root: green</span> },
              { id: "tone", label: <span className="pen pen-tone">3 and 5: red</span> },
            ]}
            onChange={(v) => setPen(v)}
          />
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
                  It's <b>
                    <MusicLabel text={answerText(item)} />
                  </b>
                  .
                </span>
                <button className="btn btn-primary btn-sm" type="button" onClick={next} autoFocus>
                  Next
                </button>
              </>
            ) : (
              <span className="small">Fix it and check again.</span>
            )}
          </span>
        )}
      </div>

      {(item.kind === "colour" || item.kind === "count" || pianoNotes) && (
        <Piano
          startC={start}
          maxOctaves={1}
          marks={pianoMarks}
          disabled={final || item.kind === "count"}
          onKey={(m) => {
            if (final) return;
            if (needsNotes) return tapNoteKey(m);
            if (item.kind === "move") return tapRootKey(m);
            if (item.kind !== "colour") return;
            setMarks((x) => {
              const y = { ...x };
              if (y[m] === pen) delete y[m];
              else y[m] = pen;
              return y;
            });
          }}
        />
      )}

      {needsNotes && usePiano && (
        <div className="stack-sm">
          {!final && (
            <div className="small muted" style={{ textAlign: "center" }}>
              <MusicLabel text="Tap a key again for its other name: F♯ or G♭." />
            </div>
          )}
          <div className="btn-row">
            <button className="btn" type="button" disabled={final} onClick={back}>
              Back
            </button>
            {!final && (
              <button className="btn btn-primary" type="button" style={{ flex: 1 }} disabled={!slots.every(Boolean)} onClick={() => submit({ kind: "notes", notes: slots as Spelled[] })}>
                {tries ? "Check again" : "Check"}
              </button>
            )}
          </div>
        </div>
      )}

      {needsNotes && !usePiano && (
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
            <button type="button" className="answer" disabled={final} onClick={back}>
              Back
            </button>
          </div>
          {!final && (
            <button className="btn btn-primary btn-block" type="button" disabled={!slots.every(Boolean)} onClick={() => submit({ kind: "notes", notes: slots as Spelled[] })}>
              {tries ? "Check again" : "Check"}
            </button>
          )}
        </div>
      )}

      {item.kind === "count" && (
        <div className="answers six">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" className="answer" disabled={final} onClick={() => submit({ kind: "number", n })}>
              {n}
            </button>
          ))}
        </div>
      )}

      {item.kind === "which" && (
        <div className="answers two">
          {(["maj", "min", "dim", "aug"] as Quality[]).map((q) => (
            <button key={q} type="button" className="answer" disabled={final} data-state={final && q === item.q ? "good" : undefined} onClick={() => submit({ kind: "quality", q })}>
              {QUALITY_NAME[q]}
            </button>
          ))}
        </div>
      )}

      {item.kind === "move" && (
        <div className="stack-sm">
          {!usePiano && (
            <>
          <div className="answers letters">
            {LETTERS.map((L) => (
              <button key={L} type="button" className="answer" disabled={final} aria-pressed={chosen?.[0] === L} onClick={() => setChosen(L)}>
                {L}
              </button>
            ))}
          </div>
          <div className="answers two">
            <button type="button" className="answer" disabled={final || !chosen} onClick={() => chosen && setChosen(chosen.endsWith("♯") ? chosen[0] : chosen[0] + "♯")} aria-label="sharp">
              <MusicLabel text="♯" />
            </button>
            <button type="button" className="answer" disabled={final || !chosen} onClick={() => chosen && setChosen(chosen.endsWith("♭") ? chosen[0] : chosen[0] + "♭")} aria-label="flat">
              <MusicLabel text="♭" />
            </button>
          </div>
            </>
          )}
          <div className="answers two">
            {(["maj", "min"] as Quality[]).map((q) => (
              <button key={q} type="button" className="answer" disabled={final} aria-pressed={chordQ === q} onClick={() => setChordQ(q)}>
                {QUALITY_NAME[q]}
              </button>
            ))}
          </div>
          {!final && (
            <button
              className="btn btn-primary btn-block"
              type="button"
              disabled={!chosen || !chordQ}
              onClick={() => chosen && chordQ && submit({ kind: "chord", root: { letter: chosen[0] as Letter, acc: chosen.endsWith("♯") ? 1 : chosen.endsWith("♭") ? -1 : 0 }, q: chordQ })}
            >
              {tries ? "Check again" : "Check"}
            </button>
          )}
        </div>
      )}

      {item.kind === "colour" && !final && (
        <div className="btn-row">
          <button className="btn" type="button" onClick={() => setMarks({})}>
            Clear
          </button>
          <button
            className="btn btn-primary"
            type="button"
            style={{ flex: 1 }}
            onClick={() =>
              submit({
                kind: "keys",
                green: Object.entries(marks).filter(([, v]) => v === "root").map(([k]) => Number(k)),
                red: Object.entries(marks).filter(([, v]) => v === "tone").map(([k]) => Number(k)),
              })
            }
          >
            {tries ? "Check again" : "Check"}
          </button>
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

function idleLine(item: TriadItem, piano: boolean): string {
  switch (item.kind) {
    case "build":
    case "spell":
      return piano ? "Tap the key for each note: the 1, then the 3, then the 5." : "Tap a letter for each note; ♯ or ♭ changes the last one.";
    case "count":
      return "Count the keys between the two marked ones.";
    case "colour":
      return "Pick a colour, then tap the keys.";
    case "which":
      return "Choose one.";
    case "move":
      return piano ? "Tap the root of the new chord, then major or minor." : "Pick the letter of the new chord, then major or minor.";
  }
}
