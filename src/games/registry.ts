import type { GameId } from "./types";
import { RHYTHM_LEVELS } from "../music/rhythm";
import { FLASH_GAMES } from "./flash";
import { TRIAD_STAGES, TRIAD_VARIANTS, triadItemLabel } from "./triads";
import { chapterOf } from "../book";
import { BOOK_VARIANTS, chapterStages } from "../book/model";

export interface GameInfo {
  id: GameId;
  name: string;
  tagline: string;
  /** Level Up category codes this game's minutes can feed. */
  codes: string[];
  /** Categorical color slot (1–4); identity only, always shown with the name. */
  slot: 1 | 2 | 3 | 4;
  stages: { name: string; blurb: string }[];
  variants: { id: string; label: string }[];
  variantLabel: string;
}

export const GAMES: GameInfo[] = [
  {
    id: "notes",
    name: "Note names",
    tagline: "Name the note on the staff, then find it on the keys.",
    codes: ["ML"],
    slot: 1,
    stages: FLASH_GAMES.notes.stages,
    variants: FLASH_GAMES.notes.variants,
    variantLabel: "Clef",
  },
  {
    id: "rhythm",
    name: "Subdivide",
    tagline: "Hear it, read it, tap it. Five in a row clears a level.",
    codes: ["CO", "ET"],
    slot: 2,
    stages: RHYTHM_LEVELS.map((l) => ({ name: l.name, blurb: l.teach })),
    variants: [
      { id: "match", label: "Listen & match" },
      { id: "read", label: "Read & tap" },
      { id: "echo", label: "Hear & tap" },
    ],
    variantLabel: "Mode",
  },
  {
    id: "intervals",
    name: "How far apart",
    tagline: "Two notes on the staff: name the distance.",
    codes: ["TH", "ET"],
    slot: 3,
    stages: FLASH_GAMES.intervals.stages,
    variants: FLASH_GAMES.intervals.variants,
    variantLabel: "Clef",
  },
  {
    id: "keys",
    name: "Key signatures",
    tagline: "Name the major key from its sharps or flats.",
    codes: ["TH"],
    slot: 4,
    stages: FLASH_GAMES.keys.stages,
    variants: FLASH_GAMES.keys.variants,
    variantLabel: "Clef",
  },
  {
    id: "triads",
    name: "Major and minor triads",
    tagline: "The theory book's triads sheet: build, count, colour and name. Each answer is checked as you go.",
    codes: ["TH"],
    slot: 1,
    stages: TRIAD_STAGES.map((s) => ({ name: s.name, blurb: s.blurb })),
    variants: TRIAD_VARIANTS,
    variantLabel: "Exercises",
  },
];

export const GAME_BY_ID = Object.fromEntries(GAMES.map((g) => [g.id, g])) as Record<string, GameInfo | undefined>;

/** A game by id: one of the five, or a chapter of the theory book ("book-t00"). */
export function gameInfo(id: string): GameInfo | undefined {
  const known = GAME_BY_ID[id];
  if (known) return known;
  const ch = chapterOf(id);
  if (!ch) return undefined;
  return {
    id: `book-${ch.id}`,
    name: `${ch.code} ${ch.title}`,
    tagline: `The theory book, ${ch.pages}: each exercise, the whole page, then the Skills Check. Each answer is checked as you go.`,
    codes: ["TH"],
    slot: 1,
    stages: chapterStages(ch),
    variants: BOOK_VARIANTS,
    variantLabel: "Exercises",
  };
}

/** The name a family or the teacher sees for a game id. */
export const gameName = (id: string) => gameInfo(id)?.name ?? id;

/** Short label for one stats item, for dashboards and "practice these" lists. */
export function itemLabel(game: GameId, item: string): string {
  if (game === "rhythm") {
    const [, rung, mode] = item.split(":");
    const m = GAME_BY_ID.rhythm?.variants.find((v) => v.id === mode)?.label ?? mode;
    return `${RHYTHM_LEVELS[Number(rung)]?.name ?? item} · ${m}`;
  }
  if (game === "triads") return triadItemLabel(item);
  const ch = chapterOf(game);
  if (ch) {
    try {
      return ch.item(item).label;
    } catch {
      return item;
    }
  }
  return FLASH_GAMES[game as keyof typeof FLASH_GAMES]?.itemLabel(item) ?? item;
}

export function stageName(game: GameId, stage: number): string {
  return gameInfo(game)?.stages[stage]?.name ?? `Stage ${stage + 1}`;
}

export function variantName(game: GameId, variant: string): string {
  return gameInfo(game)?.variants.find((v) => v.id === variant)?.label ?? variant;
}
