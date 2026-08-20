import type { FinishPayload, GameGateway } from '@/application/ports/game-gateway';
import type { Board, ModeCatalog, SessionResult, TrainingConfig } from '@/domain/game/types';
import type { HttpClient } from './http-client';

/** Адаптер к NestJS: таблицу генерирует и результат считает сервер. */
export class HttpGameGateway implements GameGateway {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  catalog(): Promise<ModeCatalog> {
    return this.http.get<ModeCatalog>('/games/catalog');
  }

  start(config: TrainingConfig): Promise<Board> {
    return this.http.post<Board>('/games', config);
  }

  finish(boardId: string, payload: FinishPayload): Promise<SessionResult> {
    return this.http.post<SessionResult>(`/games/${boardId}/finish`, payload);
  }

  async abandon(boardId: string): Promise<void> {
    await this.http.post(`/games/${boardId}/abandon`);
  }
}
