import type { Board, Cell, RunSnapshot, Tap, TapOutcome } from './types';

/**
 * Прохождение одной таблицы. Хранит шаг, нажатия и решает, верное нажатие или нет.
 * Это ядро игры: чистый класс без реактивности, его легко покрыть тестами
 * и переиспользовать в любом окружении.
 */
export class SessionRun {
  private step = 0;
  private correct = 0;
  private wrong = 0;
  private lastCorrectAtMs = 0;
  private readonly recorded: Tap[] = [];
  private readonly byId: Map<number, Cell>;

  readonly board: Board;

  constructor(board: Board) {
    this.board = board;
    this.byId = new Map(board.cells.map((cell) => [cell.id, cell]));
  }

  get total(): number {
    return this.board.sequence.length;
  }

  get finished(): boolean {
    return this.step >= this.total;
  }

  /** Ячейка, которую нужно нажать сейчас. */
  get target(): Cell | null {
    const id = this.board.sequence[this.step];
    return id === undefined ? null : (this.byId.get(id) ?? null);
  }

  /** Следующая за целью — для подсказки «дальше». */
  get upcoming(): Cell | null {
    const id = this.board.sequence[this.step + 1];
    return id === undefined ? null : (this.byId.get(id) ?? null);
  }

  get taps(): readonly Tap[] {
    return this.recorded;
  }

  snapshot(): RunSnapshot {
    const totalTaps = this.correct + this.wrong;
    return {
      step: this.step,
      total: this.total,
      correctTaps: this.correct,
      wrongTaps: this.wrong,
      accuracy: totalTaps === 0 ? 1 : this.correct / totalTaps,
      finished: this.finished,
    };
  }

  /**
   * Регистрирует нажатие и возвращает его исход.
   * Возвращает null, если таблица уже пройдена.
   */
  tap(cellId: number, atMs: number): TapOutcome | null {
    if (this.finished) {
      return null;
    }
    const expected = this.target;
    const actual = this.byId.get(cellId);
    if (!expected || !actual) {
      return null;
    }

    this.recorded.push({ cellId, atMs });

    const correct = cellId === expected.id;
    const reactionMs = correct ? Math.max(0, atMs - this.lastCorrectAtMs) : 0;

    if (correct) {
      this.correct += 1;
      this.lastCorrectAtMs = atMs;
      this.step += 1;
    } else {
      this.wrong += 1;
    }

    return { correct, expected, actual, finished: this.finished, reactionMs };
  }

  /** Время последнего верного нажатия — оно же длительность пройденной таблицы. */
  get durationMs(): number {
    return this.lastCorrectAtMs;
  }
}
