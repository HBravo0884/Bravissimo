/** The five games, and the theory book's chapters as "book-t00", "book-n1", ... */
export type GameId = "notes" | "rhythm" | "intervals" | "keys" | "triads" | `book-${string}`;
export type Format = "sprint" | "steady";

/** [correct, attempts, total response ms] */
export type ItemStat = [number, number, number];
