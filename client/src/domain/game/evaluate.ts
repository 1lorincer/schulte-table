import type { Board, Tap } from './types';

export interface Evaluation {
  completed: boolean;
  durationMs: number;
  correctTaps: number;
  wrongTaps: number;
  accuracy: number | null;
  avgReactionMs: number | null;
  bestReactionMs: number | null;
  worstReactionMs: number | null;
}

/**
 * Пересчёт итога по «сырым» нажатиям — те же правила, что и в сервисе на сервере.
 * Локальный адаптер использует это, чтобы офлайн-результаты считались одинаково.
 */
export function evaluate(board: Board, durationMs: number, taps: Tap[]): Evaluation {
  const ordered = [...taps].sort((a, b) => a.atMs - b.atMs);
  const reactions: number[] = [];

  let step = 0;
  let correctTaps = 0;
  let wrongTaps = 0;
  let lastCorrectAtMs = 0;

  for (const tap of ordered) {
    const expectedId = board.sequence[step];
    if (expectedId === undefined) break;

    if (tap.cellId === expectedId) {
      reactions.push(Math.max(0, tap.atMs - lastCorrectAtMs));
      lastCorrectAtMs = tap.atMs;
      correctTaps += 1;
      step += 1;
    } else {
      wrongTaps += 1;
    }
  }

  const totalTaps = correctTaps + wrongTaps;
  const mean = reactions.length
    ? Math.round(reactions.reduce((a, b) => a + b, 0) / reactions.length)
    : null;

  return {
    completed: step === board.sequence.length,
    durationMs: Math.max(durationMs, lastCorrectAtMs),
    correctTaps,
    wrongTaps,
    accuracy: totalTaps > 0 ? correctTaps / totalTaps : null,
    avgReactionMs: mean,
    bestReactionMs: reactions.length ? Math.min(...reactions) : null,
    worstReactionMs: reactions.length ? Math.max(...reactions) : null,
  };
}
