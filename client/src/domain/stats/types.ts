import type { GameMode } from '../game/types';

export interface StatsFilter {
  mode?: GameMode | null;
  size?: number | null;
}

export interface ModeBreakdown {
  mode: GameMode;
  games: number;
  bestDurationMs: number | null;
  avgDurationMs: number | null;
  avgAccuracy: number | null;
}

export interface SizeBreakdown {
  size: number;
  games: number;
  bestDurationMs: number | null;
  avgDurationMs: number | null;
  avgAccuracy: number | null;
}

export interface StatsSummary {
  filter: { mode: GameMode | null; size: number | null };
  gamesPlayed: number;
  gamesAbandoned: number;
  totalTimeMs: number;
  bestDurationMs: number | null;
  avgDurationMs: number | null;
  avgAccuracy: number | null;
  avgReactionMs: number | null;
  bestReactionMs: number | null;
  correctTaps: number;
  wrongTaps: number;
  /** > 0 — последние игры быстрее предыдущих */
  improvementPercent: number | null;
  lastSession: {
    id: string;
    mode: GameMode;
    size: number;
    durationMs: number | null;
    finishedAt: string | null;
  } | null;
  byMode: ModeBreakdown[];
  bySize: SizeBreakdown[];
}

export interface SessionRow {
  id: string;
  mode: GameMode;
  size: number;
  fixation: boolean;
  status: 'FINISHED' | 'ABANDONED' | 'IN_PROGRESS';
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  correctTaps: number;
  wrongTaps: number;
  accuracy: number | null;
  avgReactionMs: number | null;
  bestReactionMs: number | null;
  worstReactionMs: number | null;
}

export interface SessionsPage {
  items: SessionRow[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface ProgressPoint {
  id: string;
  mode: GameMode;
  size: number;
  durationMs: number;
  accuracy: number | null;
  avgReactionMs: number | null;
  bestSoFarMs: number | null;
  finishedAt: string | null;
}

export interface DailyPoint {
  day: string;
  games: number;
  avgDurationMs: number | null;
}

export interface DailyActivity {
  days: number;
  series: DailyPoint[];
  currentStreak: number;
}

export interface LeaderboardRow {
  rank: number;
  isMe: boolean;
  displayName: string;
  bestDurationMs: number | null;
  games: number;
}

export interface Profile {
  id: string;
  displayName: string | null;
  createdAt: string;
  lastSeenAt: string;
  gamesPlayed: number;
}
