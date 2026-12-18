import { useEffect, useRef, useState } from "react";
import { isBlackKey, letterOfWhiteKey, midiName } from "../music/pitch";

/** good/bad/hint for answers; root (green) and tone (red) for the theory book's colouring; pick for a key you chose, not yet checked. */
export type KeyMark = "good" | "bad" | "hint" | "root" | "tone" | "pick";

interface Props {
  /** Lowest C shown (MIDI). */
  startC: number;
  /** Most octaves to show when there is room; narrows to fit small screens. */
  maxOctaves?: number;
  marks?: Record<number, KeyMark>;
  onKey: (midi: number) => void;
  disabled?: boolean;
  /** Letter names on the white keys. */
  labels?: boolean;
  /** Show exactly this many octaves, even on a phone (keys get narrower). */
  octaves?: number;
  /** Keys with a small dot on them, such as middle C to find your way. */
  dots?: number[];
  /** Add the key an octave above the start at the right end (C to C). */
  closeTop?: boolean;
  /** Shorter keys, where the screen needs room for more below them. */
  short?: boolean;
}

const WHITE_W = 40;
const TALL = 150;
const BLACK_W = 24;
/** Black keys are this share of the white keys' length. */
const BLACK_SHARE = 94 / 150;
/** Black keys sit slightly off-centre between their whites, like a real keyboard. */
const BLACK_OFFSET: Record<number, number> = { 1: -3, 3: 3, 6: -4, 8: 0, 10: 4 };

/**
 * A responsive on-screen keyboard. It shows one octave on phones and more on
 * wider screens, so keys never shrink below a comfortable touch size (~44px).
 * Keys respond on pointerdown, with no tap delay.
 */
export function Piano({ startC, maxOctaves = 2, marks = {}, onKey, disabled, labels = true, octaves: fixed, dots = [], closeTop = false, short = false }: Props) {
  const WHITE_H = short ? 112 : TALL;
  const BLACK_H = Math.round(WHITE_H * BLACK_SHARE);
  const ref = useRef<HTMLDivElement>(null);
  const [fitted, setOctaves] = useState(1);
  // A fixed count draws at once, so its keys are all there on the first frame.
  const octaves = fixed ?? fitted;
  const [pressed, setPressed] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (fixed) return;
    const fit = () => {
      const w = el.clientWidth;
      setOctaves(Math.max(1, Math.min(maxOctaves, Math.floor(w / (7 * 46)))));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [maxOctaves, fixed]);

  const keys: { midi: number; black: boolean; x: number }[] = [];
  let wx = 0;
  for (let m = startC; m < startC + 12 * octaves + (closeTop ? 1 : 0); m++) {
    if (isBlackKey(m)) keys.push({ midi: m, black: true, x: wx - BLACK_W / 2 + (BLACK_OFFSET[m % 12] ?? 0) });
    else {
      keys.push({ midi: m, black: false, x: wx });
      wx += WHITE_W;
    }
  }
  const width = wx;

  const down = (midi: number) => (e: React.PointerEvent) => {
    e.preventDefault();
    if (disabled) return;
    setPressed(midi);
    onKey(midi);
  };

  const cls = (k: { midi: number; black: boolean }) =>
    ["key", k.black ? "key-black" : "key-white", marks[k.midi] ? `key-${marks[k.midi]}` : "", pressed === k.midi ? "key-down" : ""].join(" ");

  return (
    <div className="piano" ref={ref}>
      <svg viewBox={`0 0 ${width} ${WHITE_H}`} role="group" aria-label="Piano keyboard" onPointerUp={() => setPressed(null)} onPointerLeave={() => setPressed(null)}>
        {keys
          .filter((k) => !k.black)
          .map((k) => (
            <g key={k.midi} className={cls(k)} onPointerDown={down(k.midi)} role="button" aria-label={letterOfWhiteKey(k.midi) ?? ""} data-midi={k.midi}>
              <rect x={k.x + 1} y={0} width={WHITE_W - 2} height={WHITE_H} rx={5} />
              {dots.includes(k.midi) && <circle cx={k.x + WHITE_W / 2} cy={WHITE_H - 36} r={5} className="key-dot" />}
              {labels && (
                <text x={k.x + WHITE_W / 2} y={WHITE_H - 12} textAnchor="middle" className="key-label">
                  {letterOfWhiteKey(k.midi)}
                </text>
              )}
            </g>
          ))}
        {keys
          .filter((k) => k.black)
          .map((k) => (
            <g key={k.midi} className={cls(k)} onPointerDown={down(k.midi)} role="button" aria-label={`black key ${midiName(k.midi).replace(/-?\d+$/, "")}`} data-midi={k.midi}>
              <rect x={k.x} y={0} width={BLACK_W} height={BLACK_H} rx={4} />
            </g>
          ))}
      </svg>
    </div>
  );
}
