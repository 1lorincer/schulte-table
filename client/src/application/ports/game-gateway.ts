import type { Board, ModeCatalog, SessionResult, Tap, TrainingConfig } from '@/domain/game/types';

export interface FinishPayload {
  durationMs: number;
  taps: Tap[];
}

/**
 * Порт: откуда берутся таблицы и куда уходят результаты.
 * Реализации — HTTP-адаптер (NestJS) и локальный адаптер (localStorage).
 */
export interface GameGateway {
  catalog(): Promise<ModeCatalog>;
  start(config: TrainingConfig): Promise<Board>;
  finish(boardId: string, payload: FinishPayload): Promise<SessionResult>;
  abandon(boardId: string): Promise<void>;
}
