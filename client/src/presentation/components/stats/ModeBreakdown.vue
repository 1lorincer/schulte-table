<script setup lang="ts">
import type { ModeBreakdown, SizeBreakdown } from '@/domain/stats/types';
import { formatDuration, formatPercent, modeTitle } from '@/presentation/lib/format';
import { computed } from 'vue';

const props = defineProps<{ byMode: ModeBreakdown[]; bySize: SizeBreakdown[] }>();

const maxGames = computed(() =>
  Math.max(1, ...props.byMode.map((row) => row.games), ...props.bySize.map((row) => row.games)),
);
</script>

<template>
  <div class="grid gap-6 sm:grid-cols-2">
    <div>
      <p class="mb-3 text-[11px] tracking-wider text-ink-400 uppercase">По режимам</p>
      <ul class="space-y-2.5">
        <li v-for="row in byMode" :key="row.mode">
          <div class="flex items-baseline justify-between text-sm">
            <span>{{ modeTitle(row.mode) }}</span>
            <span class="tabular text-ink-200">{{ formatDuration(row.bestDurationMs) }}</span>
          </div>
          <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-800">
            <div class="h-full rounded-full bg-accent/70" :style="{ width: `${(row.games / maxGames) * 100}%` }" />
          </div>
          <p class="mt-1 text-[11px] text-ink-400">
            {{ row.games }} игр · среднее {{ formatDuration(row.avgDurationMs) }} ·
            точность {{ formatPercent(row.avgAccuracy) }}
          </p>
        </li>
      </ul>
    </div>

    <div>
      <p class="mb-3 text-[11px] tracking-wider text-ink-400 uppercase">По размерам</p>
      <ul class="space-y-2.5">
        <li v-for="row in bySize" :key="row.size">
          <div class="flex items-baseline justify-between text-sm">
            <span class="tabular">{{ row.size }}×{{ row.size }}</span>
            <span class="tabular text-ink-200">{{ formatDuration(row.bestDurationMs) }}</span>
          </div>
          <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-800">
            <div class="h-full rounded-full bg-sky-400/70" :style="{ width: `${(row.games / maxGames) * 100}%` }" />
          </div>
          <p class="mt-1 text-[11px] text-ink-400">
            {{ row.games }} игр · среднее {{ formatDuration(row.avgDurationMs) }}
          </p>
        </li>
      </ul>
    </div>
  </div>
</template>
