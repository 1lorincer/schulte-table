<script setup lang="ts">
import type { SessionResult } from '@/domain/game/types';
import BaseButton from '@/presentation/components/ui/BaseButton.vue';
import { formatDuration, formatMs, formatPercent, modeTitle } from '@/presentation/lib/format';
import { computed } from 'vue';

const props = defineProps<{ result: SessionResult }>();
const emit = defineEmits<{ again: []; close: [] }>();

const delta = computed(() => {
  if (props.result.previousBestMs === null || props.result.durationMs === null) return null;
  return props.result.durationMs - props.result.previousBestMs;
});
</script>

<template>
  <div class="fixed inset-0 z-30 flex items-end justify-center bg-ink-950/70 p-4 backdrop-blur sm:items-center">
    <div class="card w-full max-w-md p-6" role="dialog" aria-modal="true">
      <p class="text-[11px] tracking-wider text-ink-400 uppercase">
        {{ modeTitle(result.mode) }} · {{ result.size }}×{{ result.size }}
      </p>

      <div class="mt-2 flex items-baseline gap-3">
        <p class="tabular text-4xl font-bold text-accent">{{ formatDuration(result.durationMs) }}</p>
        <span
          v-if="result.isPersonalBest"
          class="rounded-full bg-accent/15 px-2 py-1 text-xs font-semibold text-accent"
        >
          Личный рекорд
        </span>
      </div>

      <p v-if="delta !== null && !result.isPersonalBest" class="mt-1 text-xs text-ink-400">
        Медленнее рекорда на {{ formatDuration(delta) }}
      </p>
      <p v-else-if="result.previousBestMs === null" class="mt-1 text-xs text-ink-400">
        Первый результат в этом режиме — теперь есть с чем сравнивать
      </p>

      <dl class="mt-5 grid grid-cols-2 gap-3 text-sm">
        <div class="rounded-xl bg-ink-800/60 px-3 py-2">
          <dt class="text-xs text-ink-400">Точность</dt>
          <dd class="tabular mt-0.5 font-semibold">{{ formatPercent(result.accuracy, 1) }}</dd>
        </div>
        <div class="rounded-xl bg-ink-800/60 px-3 py-2">
          <dt class="text-xs text-ink-400">Ошибок</dt>
          <dd class="tabular mt-0.5 font-semibold" :class="result.wrongTaps ? 'text-danger' : ''">
            {{ result.wrongTaps }}
          </dd>
        </div>
        <div class="rounded-xl bg-ink-800/60 px-3 py-2">
          <dt class="text-xs text-ink-400">Средняя реакция</dt>
          <dd class="tabular mt-0.5 font-semibold">{{ formatMs(result.avgReactionMs) }}</dd>
        </div>
        <div class="rounded-xl bg-ink-800/60 px-3 py-2">
          <dt class="text-xs text-ink-400">Самая долгая</dt>
          <dd class="tabular mt-0.5 font-semibold">{{ formatMs(result.worstReactionMs) }}</dd>
        </div>
      </dl>

      <div class="mt-6 flex flex-col gap-2 sm:flex-row">
        <BaseButton variant="primary" size="lg" block @click="emit('again')">Ещё раз</BaseButton>
        <BaseButton :to="{ name: 'stats' }" size="lg" block>Статистика</BaseButton>
      </div>
      <button
        type="button"
        class="focus-ring mt-3 w-full rounded-lg py-1 text-xs text-ink-400 hover:text-ink-200"
        @click="emit('close')"
      >
        Вернуться к настройкам
      </button>
    </div>
  </div>
</template>
