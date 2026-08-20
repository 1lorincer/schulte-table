import { SessionRun } from '@/domain/game/session-run';
import type { ModeCatalog, SessionResult, TrainingConfig } from '@/domain/game/types';
import type { GameGateway } from '../ports/game-gateway';

/**
 * Сценарии тренировки. Знает про порт, но не про HTTP и не про Vue.
 */
export class TrainingService {
  private readonly gateway: GameGateway;

  constructor(gateway: GameGateway) {
    this.gateway = gateway;
  }

  catalog(): Promise<ModeCatalog> {
    return this.gateway.catalog();
  }

  /** Просит таблицу у источника и оборачивает её в доменный объект прохождения. */
  async begin(config: TrainingConfig): Promise<SessionRun> {
    const board = await this.gateway.start(config);
    return new SessionRun(board);
  }

  /** Отправляет нажатия; итог считает сервер (или локальный адаптер по тем же правилам). */
  complete(run: SessionRun): Promise<SessionResult> {
    return this.gateway.finish(run.board.id, {
      durationMs: run.durationMs,
      taps: [...run.taps],
    });
  }

  async cancel(run: SessionRun): Promise<void> {
    if (run.finished) {
      return;
    }
    await this.gateway.abandon(run.board.id).catch(() => undefined);
  }
}
