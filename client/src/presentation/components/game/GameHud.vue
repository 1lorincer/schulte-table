<script setup lang="ts">
import type { Cell, GameMode, RunSnapshot } from '@/domain/game/types';
import { formatStopwatch, modeTitle } from '@/presentation/lib/format';
import { computed } from 'vue';

const props = defineProps<{
  mode: GameMode;
  size: number;
  elapsedMs: number;
  snapshot: RunSnapshot;
  progress: number;
  target: Cell | null;
  upcoming: Cell | null;
  hidden?: boolean;
}>();

const targetLabel = computed(() => {
  if (!props.target) return '—';
  return props.target.group === 'red' ? `${props.target.value} красное` : props.target.value;
});
</script>

<template>
  <div class="card px-5 py-4">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p class="text-[11px] tracking-wider text-ink-400 uppercase">
          {{ modeTitle(mode) }} · {{ size }}×{{ size }}
        </p>
        <p class="tabular mt-1 text-3xl font-semibold">{{ formatStopwatch(elapsedMs) }}</p>
      </div>

      <div v-if="!hidden" class="text-center">
        <p class="text-[11px] tracking-wider text-ink-400 uppercase">Ищем</p>
        <p
          class="tabular mt-1 text-3xl font-bold"
          :class="target?.group === 'red' ? 'text-rose-400' : 'text-accent'"
        >
          {{ targetLabel }}
        </p>
        <p v-if="upcoming" class="mt-0.5 text-xs text-ink-400">затем {{ upcoming.value }}</p>
      </div>

      <div class="flex gap-5 text-right">
        <div>
          <p class="text-[11px] tracking-wider text-ink-400 uppercase">Найдено</p>
          <p class="tabular mt-1 text-xl font-semibold">{{ snapshot.step }}/{{ snapshot.total }}</p>
        </div>
        <div>
          <p class="text-[11px] tracking-wider text-ink-400 uppercase">Ошибки</p>
          <p
            class="tabular mt-1 text-xl font-semibold"
            :class="snapshot.wrongTaps > 0 ? 'text-danger' : 'text-ink-200'"
          >
            {{ snapshot.wrongTaps }}
          </p>
        </div>
      </div>
    </div>

    <div class="mt-4 h-1.5 overflow-hidden rounded-full bg-ink-800">
      <div
        class="h-full rounded-full bg-accent transition-[width] duration-200"
        :style="{ width: `${Math.round(progress * 100)}%` }"
      />
    </div>
  </div>
</template>
