import type { SessionsQuery, StatsGateway } from '@/application/ports/stats-gateway';
import type { GameMode } from '@/domain/game/types';
import type {
  DailyActivity,
  LeaderboardRow,
  ProgressPoint,
  SessionsPage,
  StatsFilter,
  StatsSummary,
} from '@/domain/stats/types';
import type { HttpClient } from './http-client';

export class HttpStatsGateway implements StatsGateway {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  summary(filter: StatsFilter): Promise<StatsSummary> {
    return this.http.get<StatsSummary>('/stats/summary', {
      mode: filter.mode ?? undefined,
      size: filter.size ?? undefined,
    });
  }

  sessions(query: SessionsQuery): Promise<SessionsPage> {
    return this.http.get<SessionsPage>('/stats/sessions', {
      mode: query.mode ?? undefined,
      size: query.size ?? undefined,
      limit: query.limit,
      offset: query.offset,
    });
  }

  progress(filter: StatsFilter, limit = 30): Promise<ProgressPoint[]> {
    return this.http.get<ProgressPoint[]>('/stats/progress', {
      mode: filter.mode ?? undefined,
      size: filter.size ?? undefined,
      limit,
    });
  }

  daily(days = 30): Promise<DailyActivity> {
    return this.http.get<DailyActivity>('/stats/daily', { days });
  }

  leaderboard(mode: GameMode, size: number, limit = 10): Promise<LeaderboardRow[]> {
    return this.http.get<LeaderboardRow[]>('/stats/leaderboard', { mode, size, limit });
  }

  async reset(): Promise<number> {
    const { deleted } = await this.http.delete<{ deleted: number }>('/stats');
    return deleted;
  }
}
