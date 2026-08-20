<script setup lang="ts">
import { useContainer } from '@/app/providers/container';
import { MIN_SIZE } from '@/domain/game/grid-generator';
import { DEFAULT_CATALOG } from '@/domain/game/mode-catalog';
import type { GameMode } from '@/domain/game/types';
import type { SessionRow, StatsFilter } from '@/domain/stats/types';
import ActivityStrip from '@/presentation/components/stats/ActivityStrip.vue';
import LeaderboardTable from '@/presentation/components/stats/LeaderboardTable.vue';
import ModeBreakdown from '@/presentation/components/stats/ModeBreakdown.vue';
import ProgressChart from '@/presentation/components/stats/ProgressChart.vue';
import SessionsTable from '@/presentation/components/stats/SessionsTable.vue';
import BaseButton from '@/presentation/components/ui/BaseButton.vue';
import BaseCard from '@/presentation/components/ui/BaseCard.vue';
import EmptyState from '@/presentation/components/ui/EmptyState.vue';
import SegmentedControl from '@/presentation/components/ui/SegmentedControl.vue';
import StatTile from '@/presentation/components/ui/StatTile.vue';
import { useAsync } from '@/presentation/composables/useAsync';
import { useProfile } from '@/presentation/composables/useProfile';
import {
  formatDuration,
  formatMs,
  formatPercent,
  formatTotalTime,
  modeTitle,
  plural,
} from '@/presentation/lib/format';
import { computed, onMounted, ref, watch } from 'vue';

const PAGE_SIZE = 10;
const ALL = 'ALL' as const;
type ModeOption = { value: GameMode | typeof ALL; label: string };
type SizeOption = { value: number | typeof ALL; label: string };

const { statistics, transport } = useContainer();
const { profile, load: loadProfile, rename } = useProfile();

const mode = ref<GameMode | typeof ALL>(ALL);
const size = ref<number | typeof ALL>(ALL);
const extraRows = ref<SessionRow[]>([]);
const confirmingReset = ref(false);
const nameDraft = ref('');
const savingName = ref(false);

/** Рейтинг всегда по конкретной таблице: без фильтра берём классическую 5×5. */
const leaderboardScope = computed(() => ({
  mode: (mode.value === ALL ? 'CLASSIC' : mode.value) as GameMode,
  size: size.value === ALL ? 5 : size.value,
}));

const filter = computed<StatsFilter>(() => ({
  mode: mode.value === ALL ? null : mode.value,
  size: size.value === ALL ? null : size.value,
}));

const dashboard = useAsync(() => statistics.dashboard(filter.value, PAGE_SIZE));
const moreSessions = useAsync((offset: number) =>
  statistics.sessions({ ...filter.value, limit: PAGE_SIZE, offset }),
);

const summary = computed(() => dashboard.data.value?.summary ?? null);
const rows = computed(() => [...(dashboard.data.value?.sessions.items ?? []), ...extraRows.value]);
const hasMore = computed(() => {
  const total = dashboard.data.value?.sessions.total ?? 0;
  return rows.value.length < total;
});

const modeOptions: ModeOption[] = [
  { value: ALL, label: 'Все режимы' },
  ...DEFAULT_CATALOG.modes.map((item) => ({ value: item.id, label: item.title })),
];

const sizeOptions: SizeOption[] = [
  { value: ALL, label: 'Все' },
  ...Array.from({ length: 9 - MIN_SIZE + 1 }, (_, index) => {
    const value = MIN_SIZE + index;
    return { value, label: `${value}×${value}` };
  }),
];

function reload() {
  extraRows.value = [];
  void dashboard.run();
}

onMounted(async () => {
  reload();
  const loaded = await loadProfile(true);
  nameDraft.value = loaded?.displayName ?? '';
});

watch(filter, reload);

async function loadMore() {
  const page = await moreSessions.run(rows.value.length);
  if (page) {
    extraRows.value = [...extraRows.value, ...page.items];
  }
}

async function saveName() {
  savingName.value = true;
  try {
    await rename(nameDraft.value.trim() || null);
    reload();
  } finally {
    savingName.value = false;
  }
}

async function reset() {
  await statistics.reset();
  confirmingReset.value = false;
  reload();
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold">Статистика</h1>
        <p class="mt-1 text-sm text-ink-400">
          <span v-if="transport === 'local'">Офлайн-режим: данные лежат в этом браузере.</span>
          <span v-else>Сессии пишутся на сервер и привязаны к вашей анонимной cookie.</span>
        </p>
      </div>
      <BaseButton :to="{ name: 'play' }" variant="primary" size="sm">Тренироваться</BaseButton>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <SegmentedControl v-model="mode" compact :options="modeOptions" />
      <SegmentedControl v-model="size" compact :options="sizeOptions" />
    </div>

    <p v-if="dashboard.error.value" class="card border-danger/40 bg-danger/10 px-5 py-4 text-sm text-danger">
      {{ dashboard.error.value }}
    </p>

    <div v-else-if="dashboard.loading.value && !summary" class="card px-5 py-16 text-center text-sm text-ink-400">
      Считаем…
    </div>

    <template v-else-if="summary">
      <EmptyState
        v-if="summary.gamesPlayed === 0"
        title="Здесь пока пусто"
        description="Пройдите хотя бы одну таблицу — и появятся график прогресса, разбор по режимам и история попыток."
        class="card"
      >
        <BaseButton :to="{ name: 'play' }" variant="primary" size="sm" class="mt-3">
          Начать
        </BaseButton>
      </EmptyState>

      <template v-else>
        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile
            label="Лучшее время"
            tone="accent"
            :value="formatDuration(summary.bestDurationMs)"
            :caption="`среднее ${formatDuration(summary.avgDurationMs)}`"
          />
          <StatTile
            label="Сыграно"
            :value="String(summary.gamesPlayed)"
            :caption="`${plural(summary.gamesPlayed, ['таблица', 'таблицы', 'таблиц'])} · ${formatTotalTime(summary.totalTimeMs)} в тренировках`"
          />
          <StatTile
            label="Точность"
            :value="formatPercent(summary.avgAccuracy, 1)"
            :caption="`${summary.wrongTaps} ${plural(summary.wrongTaps, ['ошибка', 'ошибки', 'ошибок'])} всего`"
            :tone="summary.wrongTaps > 0 ? 'default' : 'accent'"
          />
          <StatTile
            label="Средняя реакция"
            :value="formatMs(summary.avgReactionMs)"
            :caption="`лучшая ${formatMs(summary.bestReactionMs)}`"
          />
        </div>

        <BaseCard
          title="Прогресс"
          :hint="
            summary.improvementPercent === null
              ? 'Нужно больше попыток, чтобы увидеть тренд'
              : summary.improvementPercent > 0
                ? `Последние попытки быстрее предыдущих на ${summary.improvementPercent}%`
                : `Последние попытки медленнее на ${Math.abs(summary.improvementPercent)}%`
          "
        >
          <ProgressChart v-if="dashboard.data.value" :points="dashboard.data.value.progress" />
        </BaseCard>

        <div class="grid gap-6 lg:grid-cols-2">
          <BaseCard title="Активность" hint="Последние 30 дней">
            <ActivityStrip v-if="dashboard.data.value" :activity="dashboard.data.value.daily" />
          </BaseCard>

          <BaseCard title="Разбор" hint="Где получается лучше">
            <ModeBreakdown :by-mode="summary.byMode" :by-size="summary.bySize" />
          </BaseCard>
        </div>

        <BaseCard title="История попыток" :padded="false">
          <SessionsTable :rows="rows" />
          <div v-if="hasMore" class="border-t border-ink-800/70 p-4 text-center">
            <BaseButton size="sm" :disabled="moreSessions.loading.value" @click="loadMore">
              Показать ещё
            </BaseButton>
          </div>
        </BaseCard>

        <div class="grid gap-6 lg:grid-cols-2">
          <BaseCard
            title="Рейтинг"
            :hint="`${modeTitle(leaderboardScope.mode)} · ${leaderboardScope.size}×${leaderboardScope.size} — лучшие результаты игроков`"
          >
            <LeaderboardTable
              v-if="dashboard.data.value?.leaderboard.length"
              :rows="dashboard.data.value.leaderboard"
            />
            <p v-else class="text-sm text-ink-400">Пока никто не проходил эту таблицу.</p>
          </BaseCard>

          <BaseCard title="Профиль" hint="Имя видно в общем рейтинге">
            <div class="flex gap-2">
              <input
                v-model="nameDraft"
                maxlength="32"
                placeholder="Аноним"
                class="focus-ring flex-1 rounded-xl border border-ink-700 bg-ink-900 px-3 py-2 text-sm"
              />
              <BaseButton size="sm" :disabled="savingName" @click="saveName">Сохранить</BaseButton>
            </div>
            <p class="mt-2 text-xs text-ink-400">
              Сессия: {{ profile?.id?.slice(0, 8) ?? '—' }} ·
              {{ profile?.gamesPlayed ?? 0 }}
              {{ plural(profile?.gamesPlayed ?? 0, ['игра', 'игры', 'игр']) }}
            </p>

            <div class="mt-5 border-t border-ink-800 pt-4">
              <template v-if="!confirmingReset">
                <BaseButton variant="danger" size="sm" @click="confirmingReset = true">
                  Очистить статистику
                </BaseButton>
              </template>
              <template v-else>
                <p class="text-sm text-ink-200">Удалить все сохранённые попытки? Это необратимо.</p>
                <div class="mt-3 flex gap-2">
                  <BaseButton variant="danger" size="sm" @click="reset">Да, удалить</BaseButton>
                  <BaseButton variant="ghost" size="sm" @click="confirmingReset = false">
                    Отмена
                  </BaseButton>
                </div>
              </template>
            </div>
          </BaseCard>
        </div>
      </template>
    </template>
  </div>
</template>
