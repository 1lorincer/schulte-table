import type {
  DailyActivity,
  DailyPoint,
  ProgressPoint,
  SessionRow,
  StatsFilter,
  StatsSummary,
} from './types';

/**
 * Те же агрегации, что делает Postgres на сервере, но над обычным массивом.
 * Используются локальным адаптером, чтобы офлайн-статистика выглядела так же.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export function matchesFilter(row: SessionRow, filter: StatsFilter): boolean {
  if (filter.mode && row.mode !== filter.mode) return false;
  if (filter.size && row.size !== filter.size) return false;
  return true;
}

const finished = (rows: SessionRow[]) =>
  rows.filter((row) => row.status === 'FINISHED' && row.durationMs !== null);

function avg(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function round(value: number | null): number | null {
  return value === null ? null : Math.round(value);
}

function min(values: number[]): number | null {
  return values.length === 0 ? null : Math.min(...values);
}

export function summarize(all: SessionRow[], filter: StatsFilter): StatsSummary {
  const rows = finished(all.filter((row) => matchesFilter(row, filter)));
  const durations = rows.map((row) => row.durationMs ?? 0);
  const latestFirst = [...rows]
    .sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))
    .map((row) => row.durationMs ?? 0);

  const groupBy = <K extends string | number>(source: SessionRow[], key: (row: SessionRow) => K) => {
    const map = new Map<K, SessionRow[]>();
    for (const row of source) {
      const bucket = map.get(key(row));
      if (bucket) bucket.push(row);
      else map.set(key(row), [row]);
    }
    return map;
  };

  const stat = (bucket: SessionRow[]) => ({
    games: bucket.length,
    bestDurationMs: min(bucket.map((row) => row.durationMs ?? 0)),
    avgDurationMs: round(avg(bucket.map((row) => row.durationMs ?? 0))),
    avgAccuracy: avg(bucket.map((row) => row.accuracy ?? 0)),
  });

  const last = [...rows].sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))[0];

  const byModeSource = finished(all.filter((row) => matchesFilter(row, { size: filter.size })));
  const bySizeSource = finished(all.filter((row) => matchesFilter(row, { mode: filter.mode })));

  return {
    filter: { mode: filter.mode ?? null, size: filter.size ?? null },
    gamesPlayed: rows.length,
    gamesAbandoned: all.filter(
      (row) => row.status === 'ABANDONED' && (!filter.mode || row.mode === filter.mode),
    ).length,
    totalTimeMs: durations.reduce((a, b) => a + b, 0),
    bestDurationMs: min(durations),
    avgDurationMs: round(avg(durations)),
    avgAccuracy: avg(rows.map((row) => row.accuracy ?? 0)),
    avgReactionMs: round(avg(rows.map((row) => row.avgReactionMs ?? 0))),
    bestReactionMs: min(rows.map((row) => row.bestReactionMs ?? 0).filter((value) => value > 0)),
    correctTaps: rows.reduce((sum, row) => sum + row.correctTaps, 0),
    wrongTaps: rows.reduce((sum, row) => sum + row.wrongTaps, 0),
    improvementPercent: improvement(latestFirst),
    lastSession: last
      ? {
          id: last.id,
          mode: last.mode,
          size: last.size,
          durationMs: last.durationMs,
          finishedAt: last.finishedAt,
        }
      : null,
    byMode: [...groupBy(byModeSource, (row) => row.mode)]
      .map(([mode, bucket]) => ({ mode, ...stat(bucket) }))
      .sort((a, b) => b.games - a.games),
    bySize: [...groupBy(bySizeSource, (row) => row.size)]
      .map(([size, bucket]) => ({ size, ...stat(bucket) }))
      .sort((a, b) => a.size - b.size),
  };
}

/** Насколько последние игры быстрее предыдущих, в процентах. */
export function improvement(latestFirst: number[]): number | null {
  if (latestFirst.length < 4) return null;
  const half = Math.min(5, Math.floor(latestFirst.length / 2));
  const recent = avg(latestFirst.slice(0, half)) ?? 0;
  const older = avg(latestFirst.slice(half, half * 2)) ?? 0;
  if (!recent || !older) return null;
  return Math.round(((older - recent) / older) * 1000) / 10;
}

export function toProgress(all: SessionRow[], filter: StatsFilter, limit: number): ProgressPoint[] {
  const rows = finished(all.filter((row) => matchesFilter(row, filter)))
    .sort((a, b) => (a.finishedAt ?? '').localeCompare(b.finishedAt ?? ''))
    .slice(-limit);

  let best = Number.POSITIVE_INFINITY;
  return rows.map((row) => {
    best = Math.min(best, row.durationMs ?? Number.POSITIVE_INFINITY);
    return {
      id: row.id,
      mode: row.mode,
      size: row.size,
      durationMs: row.durationMs ?? 0,
      accuracy: row.accuracy,
      avgReactionMs: row.avgReactionMs,
      bestSoFarMs: Number.isFinite(best) ? best : null,
      finishedAt: row.finishedAt,
    };
  });
}

export function toDaily(all: SessionRow[], days: number): DailyActivity {
  const rows = finished(all);
  const buckets = new Map<string, number[]>();

  for (const row of rows) {
    if (!row.finishedAt) continue;
    const day = row.finishedAt.slice(0, 10);
    const bucket = buckets.get(day);
    if (bucket) bucket.push(row.durationMs ?? 0);
    else buckets.set(day, [row.durationMs ?? 0]);
  }

  const series: DailyPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(Date.now() - i * DAY_MS).toISOString().slice(0, 10);
    const bucket = buckets.get(day);
    series.push({
      day,
      games: bucket?.length ?? 0,
      avgDurationMs: bucket ? round(avg(bucket)) : null,
    });
  }

  return { days, series, currentStreak: streak(series) };
}

export function streak(series: DailyPoint[]): number {
  let count = 0;
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i].games > 0) count += 1;
    else if (i !== series.length - 1) break;
  }
  return count;
}
