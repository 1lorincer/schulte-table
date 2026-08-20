<script setup lang="ts">
import type { Board } from '@/domain/game/types';
import { computed } from 'vue';

const props = defineProps<{
  board: Board;
  solvedIds: number[];
  wrongCellId: number | null;
  disabled?: boolean;
  /** Точка фиксации взгляда в центре таблицы */
  fixation?: boolean;
  /** Гасить уже нажатые числа — тренирует память и не даёт «читать» таблицу */
  hideSolved?: boolean;
}>();

const emit = defineEmits<{ tap: [cellId: number] }>();

const solved = computed(() => new Set(props.solvedIds));

// Чем больше таблица, тем мельче шрифт — иначе цифры не помещаются
const fontClass = computed(() => {
  if (props.board.size <= 3) return 'text-4xl';
  if (props.board.size <= 5) return 'text-2xl sm:text-3xl';
  if (props.board.size <= 7) return 'text-lg sm:text-2xl';
  return 'text-sm sm:text-lg';
});
</script>

<template>
  <div class="relative mx-auto w-full max-w-[min(90vw,34rem)]">
    <div
      class="grid gap-1.5 sm:gap-2"
      :style="{ gridTemplateColumns: `repeat(${board.size}, minmax(0, 1fr))` }"
      role="grid"
      :aria-label="`Таблица Шульте ${board.size} на ${board.size}`"
    >
      <button
        v-for="cell in board.cells"
        :key="cell.id"
        type="button"
        :disabled="disabled"
        class="focus-ring tabular relative flex aspect-square items-center justify-center rounded-xl border font-semibold transition-[transform,background-color,border-color,opacity] duration-150 select-none"
        :class="[
          fontClass,
          cell.group === 'red' ? 'text-rose-400' : 'text-ink-50',
          solved.has(cell.id)
            ? hideSolved
              ? 'border-ink-800 bg-ink-900/40 text-transparent'
              : 'border-accent/40 bg-accent/10 opacity-50'
            : 'border-ink-700/70 bg-ink-800/80 hover:border-ink-500 hover:bg-ink-700 active:scale-95',
          wrongCellId === cell.id ? 'shake border-danger bg-danger/20' : '',
          disabled ? 'cursor-default' : '',
        ]"
        @click="emit('tap', cell.id)"
      >
        {{ cell.value }}
      </button>
    </div>

    <span
      v-if="fixation"
      class="pointer-events-none absolute top-1/2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-[0_0_0_6px_rgba(74,222,128,0.15)]"
      aria-hidden="true"
    />
  </div>
</template>

<style scoped>
.shake {
  animation: shake 0.28s ease-in-out;
}

@keyframes shake {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-4px);
  }
  75% {
    transform: translateX(4px);
  }
}
</style>
