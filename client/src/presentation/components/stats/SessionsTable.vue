<script setup lang="ts">
import type { SessionRow } from '@/domain/stats/types';
import { formatDateTime, formatDuration, formatMs, formatPercent, modeTitle } from '@/presentation/lib/format';

defineProps<{ rows: SessionRow[] }>();
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full min-w-[640px] text-left text-sm">
      <thead class="text-[11px] tracking-wider text-ink-400 uppercase">
        <tr class="border-b border-ink-700/60">
          <th class="px-3 py-2 font-medium">Когда</th>
          <th class="px-3 py-2 font-medium">Режим</th>
          <th class="px-3 py-2 font-medium">Размер</th>
          <th class="px-3 py-2 text-right font-medium">Время</th>
          <th class="px-3 py-2 text-right font-medium">Точность</th>
          <th class="px-3 py-2 text-right font-medium">Реакция</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in rows"
          :key="row.id"
          class="border-b border-ink-800/70 last:border-0 hover:bg-ink-800/40"
        >
          <td class="px-3 py-2.5 text-ink-200">
            {{ formatDateTime(row.finishedAt ?? row.startedAt) }}
          </td>
          <td class="px-3 py-2.5">
            <span class="flex items-center gap-2">
              {{ modeTitle(row.mode) }}
              <span
                v-if="row.fixation"
                class="rounded bg-ink-700 px-1.5 py-0.5 text-[10px] text-ink-200"
                title="Тренировка с фиксацией взгляда"
              >
                фикс.
              </span>
            </span>
          </td>
          <td class="tabular px-3 py-2.5 text-ink-200">{{ row.size }}×{{ row.size }}</td>
          <td class="tabular px-3 py-2.5 text-right font-semibold">
            <span v-if="row.status === 'FINISHED'">{{ formatDuration(row.durationMs) }}</span>
            <span v-else class="text-ink-400">брошена</span>
          </td>
          <td class="tabular px-3 py-2.5 text-right" :class="row.wrongTaps ? 'text-danger' : 'text-ink-200'">
            {{ formatPercent(row.accuracy, 0) }}
          </td>
          <td class="tabular px-3 py-2.5 text-right text-ink-200">{{ formatMs(row.avgReactionMs) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
