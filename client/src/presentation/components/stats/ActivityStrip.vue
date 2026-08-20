<script setup lang="ts">
import type { DailyActivity } from '@/domain/stats/types';
import { plural } from '@/presentation/lib/format';

defineProps<{ activity: DailyActivity }>();

function tone(games: number): string {
  if (games === 0) return 'bg-ink-800';
  if (games < 3) return 'bg-accent/30';
  if (games < 6) return 'bg-accent/60';
  return 'bg-accent';
}
</script>

<template>
  <div>
    <div class="flex flex-wrap gap-1">
      <span
        v-for="day in activity.series"
        :key="day.day"
        class="h-5 w-5 rounded-[5px]"
        :class="tone(day.games)"
        :title="`${day.day}: ${day.games} ${plural(day.games, ['игра', 'игры', 'игр'])}`"
      />
    </div>
    <p class="mt-3 text-xs text-ink-400">
      Серия:
      <span class="font-semibold text-ink-50">
        {{ activity.currentStreak }}
        {{ plural(activity.currentStreak, ['день', 'дня', 'дней']) }} подряд
      </span>
      · показано {{ activity.days }} дней
    </p>
  </div>
</template>
