import type { GameMode } from '@/domain/game/types';
import type {
  DailyActivity,
  LeaderboardRow,
  ProgressPoint,
  SessionsPage,
  StatsFilter,
  StatsSummary,
} from '@/domain/stats/types';

export interface SessionsQuery extends StatsFilter {
  limit?: number;
  offset?: number;
}

/** Порт: хранилище статистики пользователя. */
export interface StatsGateway {
  summary(filter: StatsFilter): Promise<StatsSummary>;
  sessions(query: SessionsQuery): Promise<SessionsPage>;
  progress(filter: StatsFilter, limit?: number): Promise<ProgressPoint[]>;
  daily(days?: number): Promise<DailyActivity>;
  leaderboard(mode: GameMode, size: number, limit?: number): Promise<LeaderboardRow[]>;
  reset(): Promise<number>;
}
