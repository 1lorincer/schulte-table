import type { SessionsQuery, StatsGateway } from '@/application/ports/stats-gateway';
import type { GameMode } from '@/domain/game/types';
import { matchesFilter, summarize, toDaily, toProgress } from '@/domain/stats/aggregate';
import type {
  DailyActivity,
  LeaderboardRow,
  ProgressPoint,
  SessionsPage,
  StatsFilter,
  StatsSummary,
} from '@/domain/stats/types';
import type { LocalStore } from './local-store';

/** Агрегации те же, что в Postgres, но считаются доменными функциями над массивом. */
export class LocalStatsGateway implements StatsGateway {
  private readonly store: LocalStore;

  constructor(store: LocalStore) {
    this.store = store;
  }

  async summary(filter: StatsFilter): Promise<StatsSummary> {
    return summarize(this.store.sessions(), filter);
  }

  async sessions(query: SessionsQuery): Promise<SessionsPage> {
    const limit = query.limit ?? 20;
    const offset = query.offset ?? 0;
    const all = this.store
      .sessions()
      .filter((row) => matchesFilter(row, query))
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

    const items = all.slice(offset, offset + limit);
    return { items, total: all.length, limit, offset, hasMore: offset + items.length < all.length };
  }

  async progress(filter: StatsFilter, limit = 30): Promise<ProgressPoint[]> {
    return toProgress(this.store.sessions(), filter, limit);
  }

  async daily(days = 30): Promise<DailyActivity> {
    return toDaily(this.store.sessions(), days);
  }

  /** Офлайн соревноваться не с кем — показываем собственные лучшие попытки. */
  async leaderboard(mode: GameMode, size: number, limit = 10): Promise<LeaderboardRow[]> {
    const name = this.store.profile().displayName ?? 'Вы';
    return this.store
      .sessions()
      .filter((row) => row.mode === mode && row.size === size && row.status === 'FINISHED')
      .sort((a, b) => (a.durationMs ?? 0) - (b.durationMs ?? 0))
      .slice(0, limit)
      .map((row, index) => ({
        rank: index + 1,
        isMe: true,
        displayName: name,
        bestDurationMs: row.durationMs,
        games: 1,
      }));
  }

  async reset(): Promise<number> {
    return this.store.clear();
  }
}
