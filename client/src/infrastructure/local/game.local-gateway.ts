import type { FinishPayload, GameGateway } from '@/application/ports/game-gateway';
import { evaluate } from '@/domain/game/evaluate';
import { generateBoard } from '@/domain/game/grid-generator';
import { DEFAULT_CATALOG } from '@/domain/game/mode-catalog';
import type { Board, ModeCatalog, SessionResult, TrainingConfig } from '@/domain/game/types';
import type { SessionRow } from '@/domain/stats/types';
import type { LocalStore } from './local-store';

/**
 * Тот же порт, но без сети: таблицу генерируем на месте, результат считаем
 * доменной функцией и складываем в localStorage.
 */
export class LocalGameGateway implements GameGateway {
  private readonly boards = new Map<string, Board>();

  private readonly store: LocalStore;

  constructor(store: LocalStore) {
    this.store = store;
  }

  async catalog(): Promise<ModeCatalog> {
    return DEFAULT_CATALOG;
  }

  async start(config: TrainingConfig): Promise<Board> {
    const board = generateBoard(config, this.store.newId());
    this.boards.set(board.id, board);
    return board;
  }

  async finish(boardId: string, payload: FinishPayload): Promise<SessionResult> {
    const board = this.boards.get(boardId);
    if (!board) {
      throw new Error('Таблица не найдена в локальном хранилище');
    }

    const result = evaluate(board, payload.durationMs, payload.taps);
    const previousBest = this.bestFor(board.mode, board.size);

    const row: SessionRow = {
      id: board.id,
      mode: board.mode,
      size: board.size,
      fixation: board.fixation,
      status: result.completed ? 'FINISHED' : 'ABANDONED',
      startedAt: board.startedAt,
      finishedAt: new Date().toISOString(),
      durationMs: result.durationMs,
      correctTaps: result.correctTaps,
      wrongTaps: result.wrongTaps,
      accuracy: result.accuracy,
      avgReactionMs: result.avgReactionMs,
      bestReactionMs: result.bestReactionMs,
      worstReactionMs: result.worstReactionMs,
    };

    this.store.save(row);
    this.boards.delete(boardId);

    return {
      ...row,
      completed: result.completed,
      isPersonalBest: result.completed && (previousBest === null || result.durationMs < previousBest),
      previousBestMs: previousBest,
    };
  }

  async abandon(boardId: string): Promise<void> {
    const board = this.boards.get(boardId);
    if (!board) return;
    this.store.save({
      id: board.id,
      mode: board.mode,
      size: board.size,
      fixation: board.fixation,
      status: 'ABANDONED',
      startedAt: board.startedAt,
      finishedAt: new Date().toISOString(),
      durationMs: null,
      correctTaps: 0,
      wrongTaps: 0,
      accuracy: null,
      avgReactionMs: null,
      bestReactionMs: null,
      worstReactionMs: null,
    });
    this.boards.delete(boardId);
  }

  private bestFor(mode: Board['mode'], size: number): number | null {
    const durations = this.store
      .sessions()
      .filter((row) => row.mode === mode && row.size === size && row.status === 'FINISHED')
      .map((row) => row.durationMs)
      .filter((value): value is number => value !== null);
    return durations.length ? Math.min(...durations) : null;
  }
}
