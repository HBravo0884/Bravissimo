import { useState } from "react";
import { apiBase, store } from "../data/store";
import { GAMES, gameInfo, itemLabel } from "../games/registry";
import { FlashRound, type RoundResult } from "../games/FlashRound";
import { RhythmRound, type RhythmMode, type RhythmResult } from "../games/RhythmRound";
import { TriadsRound } from "../games/TriadsRound";
import { BookRound } from "../games/BookRound";
import { BOOK, chapterOf } from "../book";
import type { GameId, ItemStat } from "../games/types";
import { RHYTHM_LEVELS } from "../music/rhythm";
import { unlockAudio } from "../music/audio";
import { getPref, setPref } from "../prefs";
import { packetFor } from "../../shared/levelup";
import { isoDate } from "../../shared/dates";
import { href } from "../router";
import { Icon, MusicLabel, Segmented } from "../components/ui";

interface Setup {
  stage: number;
  variant: string;
  input: "pad" | "piano";
  bpm: number;
}

const isGame = (g: string): g is GameId => !!gameInfo(g);

/**
 * Short games that practise what a card asks. No points, no badges, no clock:
 * the summary is what was right, five in a row at a stated setting, and the
 * minutes, which go to the open ear or theory app packet as Reported.
 */
export function Practice({ token, game }: { token: string; game: string }) {
  // With no family link, this is the teacher trying a game: nothing is recorded.
  const teacher = !token;
  const base = teacher ? "/games" : `/f/${token}/play`;
  // "book" is the theory book's list of chapters; "book-t00" and so on are its chapter games.
  const bookList = game === "book";
  const g: GameId = isGame(game) ? game : "notes";
  const info = gameInfo(g)!;
  const chapter = chapterOf(g);
  const checked = g === "triads" || !!chapter;
  const [setup, setSetup] = useState<Setup>(() => getPref<Setup>(`setup.${g}`, { stage: 0, variant: info.variants[0].id, input: checked ? "piano" : "pad", bpm: 76 }));
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<"choose" | "play" | "done">("choose");
  const [result, setResult] = useState<(RoundResult & { cleared?: number[]; second?: number; missed?: string[] }) | null>(null);
  const [sent, setSent] = useState<"" | "sent" | "queued" | "try">("");
  const history = getPref<Record<string, ItemStat>>(`history.${g}`, {});

  const save = (s: Setup) => {
    setSetup(s);
    setPref(`setup.${g}`, s);
  };

  const setting = () => {
    const stage = info.stages[setup.stage]?.name ?? "";
    const variant = info.variants.find((v) => v.id === setup.variant)?.label ?? setup.variant;
    if (g === "rhythm") return `Subdivide ${String(setup.stage + 1).padStart(2, "0")}, ${variant}`;
    // The Skills Check sets are fixed questions: no "sheet's own" or "new ones".
    if (chapter && setup.stage > chapter.steps.length) return `${info.name}, ${stage}`;
    return `${info.name}, ${stage}, ${variant}`;
  };

  const finish = async (r: RoundResult & { cleared?: number[]; bpm?: number; second?: number; missed?: string[] }) => {
    setResult(r);
    setPhase("done");
    if (r.bpm) save({ ...setup, bpm: r.bpm });
    // Weak spots come back more often next time, on this device.
    const merged = { ...history };
    for (const [k, v] of Object.entries(r.items)) {
      const c = merged[k] ?? [0, 0, 0];
      merged[k] = [c[0] + v[0], c[1] + v[1], c[2] + v[2]];
    }
    setPref(`history.${g}`, merged);
    if (!r.attempts) return;
    if (teacher) {
      setSent("try");
      return;
    }
    const five = (r.cleared?.length ?? 0) > 0 || r.bestStreak >= 5 ? [setting()] : [];
    const slow = Object.entries(r.items)
      .filter(([, v]) => v[1] > 0 && v[0] / v[1] < 0.7)
      .map(([k]) => itemLabel(g, k))
      .slice(0, 4);
    const minutes = Math.round((r.durationMs / 60000) * 10) / 10;
    const packet = `${packetFor(g)}`;
    const summary = { rounds: 1, attempts: r.attempts, correct: r.correct, fiveInARow: five, slow };
    if (token.startsWith("demo")) {
      const s = store.data().students.find((x) => x.familyKey === token);
      if (s) store.create("practice", { student: s.id, date: isoDate(), game: g, minutes, countsToward: packet, summary, key: `${s.id}|${isoDate()}|${g}` });
      setSent("sent");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/family`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: token, action: "practice", game: g, minutes, countsToward: packet, summary }) });
      setSent(res.ok ? "sent" : "queued");
    } catch {
      setSent("queued");
    }
  };

  if (phase === "play") {
    const play = chapter ? (
      <BookRound key={round} chapter={chapter} stage={setup.stage} variant={setup.variant} input={setup.input} history={history} onFinish={(r) => void finish(r)} onQuit={() => setPhase("choose")} />
    ) : g === "triads" ? (
        <TriadsRound key={round} stage={setup.stage} variant={setup.variant} input={setup.input} history={history} onFinish={(r) => void finish(r)} onQuit={() => setPhase("choose")} />
      ) : g === "rhythm" ? (
        <RhythmRound key={round} rung={setup.stage} mode={setup.variant as RhythmMode} initialBpm={setup.bpm} alreadyCleared={false} onFinish={(r: RhythmResult) => void finish(r)} onQuit={() => setPhase("choose")} />
      ) : (
        <FlashRound key={round} config={{ game: g as "notes" | "intervals" | "keys", stage: setup.stage, variant: setup.variant, format: "steady", input: setup.input, midi: false }} history={history} onFinish={(r) => void finish(r)} onQuit={() => setPhase("choose")} />
      );
    if (teacher) return play;
    return (
      <div className="family-shell">
        <main className="main playing">{play}</main>
      </div>
    );
  }

  const body = (
    <>
        <a className="small" href={href(teacher ? "/more" : `/f/${token}`)}>
          <Icon name="back" size={16} /> {teacher ? "More" : "This week"}
        </a>
        {teacher && <p className="small muted">The games the family page opens. A try-out here is not recorded for any student.</p>}
        {phase === "done" && result && (
          <section className="card pad stack-sm">
            <h2>{info.name}</h2>
            {checked ? (
              <>
                <p>
                  {result.correct} of {result.attempts} right the first time
                  {result.second ? `, ${result.second} more the second time` : ""}. Best run: {result.bestStreak} in a row.
                </p>
                {(result.missed?.length ?? 0) > 0 && (
                  <p className="small">
                    Look at these again: <MusicLabel text={(result.missed ?? []).map((k) => itemLabel(g, k)).join("; ")} />.
                  </p>
                )}
              </>
            ) : (
              <p>
                {result.correct} of {result.attempts} right. Best run: {result.bestStreak} in a row.
              </p>
            )}
            {(result.cleared?.length ?? 0) > 0 || result.bestStreak >= 5 ? <p className="good-text">Five in a row at {setting()}. Show me at your lesson.</p> : null}
            <p className="small muted">
              {Math.max(1, Math.round(result.durationMs / 60000))} min.{" "}
              {sent === "sent"
                ? "Your minutes reached your teacher."
                : sent === "queued"
                  ? "Your minutes will send when you are back online."
                  : sent === "try"
                    ? "A try-out: nothing was recorded."
                    : ""}
            </p>
            <div className="btn-row">
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => {
                  unlockAudio();
                  setRound((n) => n + 1);
                  setSent("");
                  setPhase("play");
                }}
              >
                Again
              </button>
              <button className="btn" type="button" onClick={() => setPhase("choose")}>
                Change the setting
              </button>
            </div>
          </section>
        )}

        <nav className="row-wrap" aria-label="Games">
          {GAMES.map((x) => (
            <a key={x.id} className={`pill-button ${x.id === g && !bookList ? "on" : ""}`} href={href(`${base}/${x.id}`)} onClick={() => setPhase("choose")}>
              {x.name}
            </a>
          ))}
          <a className={`pill-button ${bookList || chapter ? "on" : ""}`} href={href(`${base}/book`)} onClick={() => setPhase("choose")}>
            Theory book
          </a>
        </nav>

        {bookList && (
          <section className="card pad stack">
            <div>
              <h1>Theory book</h1>
              <p className="muted">Each chapter's sheet as a game: every exercise, the whole page, then the Skills Check, set A and set B. Each answer is checked as you go.</p>
            </div>
            <ul className="book-list" aria-label="Chapters">
              {BOOK.map((b) => (
                <li key={b.code}>
                  {b.game ? (
                    <a href={href(`${base}/${b.game}`)} onClick={() => setPhase("choose")}>
                      <span className="code">{b.code}</span>
                      <span className="grow">
                        <b>
                          <MusicLabel text={b.title} />
                        </b>{" "}
                        <span className="small muted">{b.pages}</span>
                      </span>
                    </a>
                  ) : (
                    <span className="book-later">
                      <span className="code">{b.code}</span>
                      <span className="grow">
                        <MusicLabel text={b.title} /> <span className="small muted">{b.pages}, coming</span>
                      </span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <p className="small muted">Pass every skill at your lesson, and your teacher opens the next sheet.</p>
          </section>
        )}

        {phase === "choose" && !bookList && (
          <section className="card pad stack">
            <div>
              {(chapter || g === "triads") && (
                <a className="small" href={href(`${base}/book`)} onClick={() => setPhase("choose")}>
                  <Icon name="back" size={14} /> All chapters
                </a>
              )}
              <h1>
                <MusicLabel text={info.name} />
              </h1>
              <p className="muted">{info.tagline}</p>
            </div>
            <div className="field">
              <span>{g === "rhythm" ? "Level" : "Step"}</span>
              <div className="stage-list">
                {(g === "rhythm" ? RHYTHM_LEVELS.map((l) => ({ name: l.name, blurb: l.teach })) : info.stages).map((s, i) => (
                  <button key={i} type="button" className={`stage-choice ${setup.stage === i ? "on" : ""}`} aria-pressed={setup.stage === i} onClick={() => save({ ...setup, stage: i })}>
                    <b>
                      {g === "rhythm" ? `${String(i + 1).padStart(2, "0")} ` : ""}
                      {s.name}
                    </b>
                    <span className="small muted">{s.blurb}</span>
                  </button>
                ))}
              </div>
            </div>
            {!(chapter && setup.stage > chapter.steps.length) && (
              <div className="field">
                <span>{info.variantLabel}</span>
                <Segmented label={info.variantLabel} value={setup.variant} options={info.variants.map((v) => ({ id: v.id, label: v.label }))} onChange={(v) => save({ ...setup, variant: v })} />
              </div>
            )}
            {(g === "notes" || checked) && (
              <div className="field">
                <span>Answer with</span>
                <Segmented
                  label="Answer with"
                  value={setup.input}
                  options={[
                    { id: "pad", label: "Letters" },
                    { id: "piano", label: "Piano keys" },
                  ]}
                  onChange={(v) => save({ ...setup, input: v })}
                />
              </div>
            )}
            {chapter && (
              <p className="small at-lesson">
                At the lesson: <MusicLabel text={chapter.atLesson} />
              </p>
            )}
            <p className="small muted">Your teacher sets the step with you in the lesson and writes it on the card.</p>
            <button
              className="btn btn-primary btn-block"
              type="button"
              onClick={() => {
                unlockAudio();
                setRound((n) => n + 1);
                setSent("");
                setPhase("play");
              }}
            >
              <Icon name="play" size={18} /> Start
            </button>
          </section>
        )}
    </>
  );
  if (teacher) return <div className="stack page-narrow">{body}</div>;
  return (
    <div className="family-shell">
      <div className="band" aria-hidden="true" />
      <main className="family-main stack">{body}</main>
    </div>
  );
}
