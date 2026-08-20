import { Injectable } from '@nestjs/common';
import { Prisma, SessionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  DailyQueryDto,
  LeaderboardQueryDto,
  ProgressQueryDto,
  SessionsQueryDto,
  StatsFilterDto,
} from './dto/stats-query.dto';

const DAY_MS = 24 * 60 * 60 * 1000;

interface DailyRow {
  day: string;
  games: number;
  avgDurationMs: number | null;
}

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  private finishedWhere(userId: string, filter: StatsFilterDto): Prisma.GameSessionWhereInput {
    return {
      userId,
      status: SessionStatus.FINISHED,
      durationMs: { not: null },
      ...(filter.mode ? { mode: filter.mode } : {}),
      ...(filter.size ? { size: filter.size } : {}),
    };
  }

  async summary(userId: string, filter: StatsFilterDto) {
    const where = this.finishedWhere(userId, filter);

    const [totals, abandoned, byMode, bySize, last, trendRows] = await Promise.all([
      this.prisma.gameSession.aggregate({
        where,
        _count: { _all: true },
        _sum: { durationMs: true, correctTaps: true, wrongTaps: true },
        _min: { durationMs: true, bestReactionMs: true },
        _avg: { durationMs: true, accuracy: true, avgReactionMs: true },
      }),
      this.prisma.gameSession.count({
        where: { userId, status: SessionStatus.ABANDONED, ...(filter.mode ? { mode: filter.mode } : {}) },
      }),
      this.prisma.gameSession.groupBy({
        by: ['mode'],
        where: this.finishedWhere(userId, { size: filter.size }),
        _count: { _all: true },
        _min: { durationMs: true },
        _avg: { durationMs: true, accuracy: true },
      }),
      this.prisma.gameSession.groupBy({
        by: ['size'],
        where: this.finishedWhere(userId, { mode: filter.mode }),
        _count: { _all: true },
        _min: { durationMs: true },
        _avg: { durationMs: true, accuracy: true },
        orderBy: { size: 'asc' },
      }),
      this.prisma.gameSession.findFirst({
        where,
        orderBy: { finishedAt: 'desc' },
        select: { id: true, finishedAt: true, durationMs: true, mode: true, size: true },
      }),
      this.prisma.gameSession.findMany({
        where,
        orderBy: { finishedAt: 'desc' },
        take: 10,
        select: { durationMs: true },
      }),
    ]);

    return {
      filter: { mode: filter.mode ?? null, size: filter.size ?? null },
      gamesPlayed: totals._count._all,
      gamesAbandoned: abandoned,
      totalTimeMs: totals._sum.durationMs ?? 0,
      bestDurationMs: totals._min.durationMs,
      avgDurationMs: round(totals._avg.durationMs),
      avgAccuracy: totals._avg.accuracy,
      avgReactionMs: round(totals._avg.avgReactionMs),
      bestReactionMs: totals._min.bestReactionMs,
      correctTaps: totals._sum.correctTaps ?? 0,
      wrongTaps: totals._sum.wrongTaps ?? 0,
      /** Насколько последние 5 игр быстрее предыдущих 5, в процентах (> 0 — прогресс) */
      improvementPercent: improvement(trendRows.map((row) => row.durationMs ?? 0)),
      lastSession: last
        ? {
            id: last.id,
            mode: last.mode,
            size: last.size,
            durationMs: last.durationMs,
            finishedAt: last.finishedAt?.toISOString() ?? null,
          }
        : null,
      byMode: byMode
        .map((row) => ({
          mode: row.mode,
          games: row._count._all,
          bestDurationMs: row._min.durationMs,
          avgDurationMs: round(row._avg.durationMs),
          avgAccuracy: row._avg.accuracy,
        }))
        .sort((a, b) => b.games - a.games),
      bySize: bySize.map((row) => ({
        size: row.size,
        games: row._count._all,
        bestDurationMs: row._min.durationMs,
        avgDurationMs: round(row._avg.durationMs),
        avgAccuracy: row._avg.accuracy,
      })),
    };
  }

  async sessions(userId: string, query: SessionsQueryDto) {
    const limit = query.limit ?? 20;
    const offset = query.offset ?? 0;
    const where: Prisma.GameSessionWhereInput = {
      userId,
      status: { in: [SessionStatus.FINISHED, SessionStatus.ABANDONED] },
      ...(query.mode ? { mode: query.mode } : {}),
      ...(query.size ? { size: query.size } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.gameSession.findMany({
        where,
        orderBy: { startedAt: 'desc' },
        skip: offset,
        take: limit,
        select: {
          id: true,
          mode: true,
          size: true,
          fixation: true,
          status: true,
          startedAt: true,
          finishedAt: true,
          durationMs: true,
          correctTaps: true,
          wrongTaps: true,
          accuracy: true,
          avgReactionMs: true,
          bestReactionMs: true,
          worstReactionMs: true,
        },
      }),
      this.prisma.gameSession.count({ where }),
    ]);

    return {
      items: items.map((item) => ({
        ...item,
        startedAt: item.startedAt.toISOString(),
        finishedAt: item.finishedAt?.toISOString() ?? null,
      })),
      total,
      limit,
      offset,
      hasMore: offset + items.length < total,
    };
  }

  /** Хронология для графика: слева старые игры, справа свежие. */
  async progress(userId: string, query: ProgressQueryDto) {
    const limit = query.limit ?? 30;
    const rows = await this.prisma.gameSession.findMany({
      where: this.finishedWhere(userId, query),
      orderBy: { finishedAt: 'desc' },
      take: limit,
      select: {
        id: true,
        mode: true,
        size: true,
        durationMs: true,
        accuracy: true,
        avgReactionMs: true,
        finishedAt: true,
      },
    });

    let best = Number.POSITIVE_INFINITY;
    return rows
      .reverse()
      .map((row) => {
        best = Math.min(best, row.durationMs ?? Number.POSITIVE_INFINITY);
        return {
          id: row.id,
          mode: row.mode,
          size: row.size,
          durationMs: row.durationMs ?? 0,
          accuracy: row.accuracy,
          avgReactionMs: row.avgReactionMs,
          bestSoFarMs: Number.isFinite(best) ? best : null,
          finishedAt: row.finishedAt?.toISOString() ?? null,
        };
      });
  }

  /** Активность по дням — для полоски вовлечённости и подсчёта серии. */
  async daily(userId: string, query: DailyQueryDto) {
    const days = query.days ?? 30;
    const since = new Date(Date.now() - (days - 1) * DAY_MS);
    since.setHours(0, 0, 0, 0);

    const rows = await this.prisma.$queryRaw<DailyRow[]>`
      SELECT to_char(date_trunc('day', "finishedAt"), 'YYYY-MM-DD') AS day,
             count(*)::int AS games,
             avg("durationMs")::int AS "avgDurationMs"
      FROM "GameSession"
      WHERE "userId" = ${userId}
        AND "status" = 'FINISHED'
        AND "finishedAt" >= ${since}
      GROUP BY 1
      ORDER BY 1
    `;

    const byDay = new Map(rows.map((row) => [row.day, row]));
    const series: DailyRow[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(Date.now() - i * DAY_MS);
      const key = date.toISOString().slice(0, 10);
      series.push(byDay.get(key) ?? { day: key, games: 0, avgDurationMs: null });
    }

    return { days, series, currentStreak: streak(series) };
  }

  /** Общий зачёт по лучшему времени, по одному результату на игрока. */
  async leaderboard(userId: string, query: LeaderboardQueryDto) {
    const limit = query.limit ?? 10;
    const grouped = await this.prisma.gameSession.groupBy({
      by: ['userId'],
      where: {
        mode: query.mode,
        size: query.size,
        status: SessionStatus.FINISHED,
        durationMs: { not: null },
      },
      _min: { durationMs: true },
      _count: { _all: true },
      orderBy: { _min: { durationMs: 'asc' } },
      take: limit,
    });

    const users = await this.prisma.user.findMany({
      where: { id: { in: grouped.map((row) => row.userId) } },
      select: { id: true, displayName: true },
    });
    const names = new Map(users.map((user) => [user.id, user.displayName]));

    return grouped.map((row, index) => ({
      rank: index + 1,
      isMe: row.userId === userId,
      displayName: names.get(row.userId) ?? `Аноним ${row.userId.slice(0, 4)}`,
      bestDurationMs: row._min.durationMs,
      games: row._count._all,
    }));
  }

  async reset(userId: string) {
    const { count } = await this.prisma.gameSession.deleteMany({ where: { userId } });
    return { deleted: count };
  }
}

function round(value: number | null | undefined): number | null {
  return value === null || value === undefined ? null : Math.round(value);
}

/** Сравнивает среднее время последних 5 игр с пятью предыдущими. */
function improvement(latestFirst: number[]): number | null {
  if (latestFirst.length < 4) {
    return null;
  }
  const half = Math.min(5, Math.floor(latestFirst.length / 2));
  const recent = avg(latestFirst.slice(0, half));
  const older = avg(latestFirst.slice(half, half * 2));
  if (!recent || !older) {
    return null;
  }
  return Math.round(((older - recent) / older) * 1000) / 10;
}

function avg(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Сколько дней подряд играли, считая с сегодняшнего (или вчерашнего) дня. */
function streak(series: DailyRow[]): number {
  let count = 0;
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i].games > 0) {
      count += 1;
    } else if (i !== series.length - 1) {
      break;
    }
  }
  return count;
}

