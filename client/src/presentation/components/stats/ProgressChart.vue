<script setup lang="ts">
import type { ProgressPoint } from '@/domain/stats/types';
import { formatDateTime, formatDuration } from '@/presentation/lib/format';
import { computed } from 'vue';

const props = defineProps<{ points: ProgressPoint[] }>();

const WIDTH = 640;
const HEIGHT = 220;
const PADDING = { top: 16, right: 14, bottom: 26, left: 52 };

const bounds = computed(() => {
  const values = props.points.map((point) => point.durationMs);
  const max = values.length ? Math.max(...values) : 1;
  const min = values.length ? Math.min(...values) : 0;
  // Небольшой запас сверху и снизу, чтобы линия не липла к рамке
  const pad = Math.max((max - min) * 0.15, 500);
  return { min: Math.max(0, min - pad), max: max + pad };
});

function x(index: number): number {
  const span = Math.max(props.points.length - 1, 1);
  return PADDING.left + (index / span) * (WIDTH - PADDING.left - PADDING.right);
}

function y(value: number): number {
  const { min, max } = bounds.value;
  const ratio = max === min ? 0.5 : (value - min) / (max - min);
  return HEIGHT - PADDING.bottom - ratio * (HEIGHT - PADDING.top - PADDING.bottom);
}

const durationPath = computed(() =>
  props.points.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index)},${y(point.durationMs)}`).join(' '),
);

const areaPath = computed(() => {
  if (props.points.length === 0) return '';
  const base = HEIGHT - PADDING.bottom;
  return `${durationPath.value} L${x(props.points.length - 1)},${base} L${x(0)},${base} Z`;
});

const bestPath = computed(() =>
  props.points
    .filter((point) => point.bestSoFarMs !== null)
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index)},${y(point.bestSoFarMs ?? 0)}`)
    .join(' '),
);

const ticks = computed(() => {
  const { min, max } = bounds.value;
  return [max, (max + min) / 2, min].map((value) => ({ value, y: y(value) }));
});
</script>

<template>
  <div class="w-full overflow-x-auto">
    <svg
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      class="h-auto w-full min-w-[420px]"
      role="img"
      aria-label="График времени прохождения"
    >
      <g>
        <line
          v-for="tick in ticks"
          :key="tick.value"
          :x1="PADDING.left"
          :x2="WIDTH - PADDING.right"
          :y1="tick.y"
          :y2="tick.y"
          stroke="currentColor"
          class="text-ink-700"
          stroke-dasharray="3 5"
        />
        <text
          v-for="tick in ticks"
          :key="`label-${tick.value}`"
          :x="PADDING.left - 8"
          :y="tick.y + 4"
          text-anchor="end"
          class="fill-ink-400 text-[11px]"
        >
          {{ formatDuration(tick.value) }}
        </text>
      </g>

      <path :d="areaPath" fill="url(#areaFill)" opacity="0.5" />
      <path :d="durationPath" fill="none" stroke="var(--color-accent)" stroke-width="2.5" stroke-linejoin="round" />
      <path
        :d="bestPath"
        fill="none"
        stroke="#60a5fa"
        stroke-width="1.5"
        stroke-dasharray="5 4"
        opacity="0.8"
      />

      <g>
        <circle
          v-for="(point, index) in points"
          :key="point.id"
          :cx="x(index)"
          :cy="y(point.durationMs)"
          r="3.5"
          fill="var(--color-ink-950)"
          stroke="var(--color-accent)"
          stroke-width="2"
        >
          <title>{{ formatDuration(point.durationMs) }} · {{ formatDateTime(point.finishedAt) }}</title>
        </circle>
      </g>

      <defs>
        <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--color-accent)" stop-opacity="0.35" />
          <stop offset="100%" stop-color="var(--color-accent)" stop-opacity="0" />
        </linearGradient>
      </defs>
    </svg>

    <p class="mt-2 flex gap-4 text-xs text-ink-400">
      <span class="flex items-center gap-1.5">
        <span class="h-0.5 w-4 bg-accent"></span> время прохождения
      </span>
      <span class="flex items-center gap-1.5">
        <span class="h-0.5 w-4 border-t border-dashed border-[#60a5fa]"></span> рекорд на тот момент
      </span>
    </p>
  </div>
</template>
