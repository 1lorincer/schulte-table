import type { GameMode } from '@/domain/game/types';
import type {
  DailyActivity,
  LeaderboardRow,
  ProgressPoint,
  SessionsPage,
  StatsFilter,
  StatsSummary,
} from '@/domain/stats/types';
import type { SessionsQuery, StatsGateway } from '../ports/stats-gateway';

export interface Dashboard {
  summary: StatsSummary;
  progress: ProgressPoint[];
  daily: DailyActivity;
  sessions: SessionsPage;
  leaderboard: LeaderboardRow[];
}

const DEFAULT_LEADERBOARD: { mode: GameMode; size: number } = { mode: 'CLASSIC', size: 5 };

export class StatisticsService {
  private readonly gateway: StatsGateway;

  constructor(gateway: StatsGateway) {
    this.gateway = gateway;
  }

  /** Один вызов на всю страницу статистики — запросы уходят параллельно. */
  async dashboard(filter: StatsFilter, pageSize = 10): Promise<Dashboard> {
    const [summary, progress, daily, sessions, leaderboard] = await Promise.all([
      this.gateway.summary(filter),
      this.gateway.progress(filter, 30),
      this.gateway.daily(30),
      this.gateway.sessions({ ...filter, limit: pageSize, offset: 0 }),
      this.gateway.leaderboard(
        filter.mode ?? DEFAULT_LEADERBOARD.mode,
        filter.size ?? DEFAULT_LEADERBOARD.size,
        10,
      ),
    ]);
    return { summary, progress, daily, sessions, leaderboard };
  }

  summary(filter: StatsFilter): Promise<StatsSummary> {
    return this.gateway.summary(filter);
  }

  sessions(query: SessionsQuery): Promise<SessionsPage> {
    return this.gateway.sessions(query);
  }

  reset(): Promise<number> {
    return this.gateway.reset();
  }
}
