<script setup lang="ts">
import type { LeaderboardRow } from '@/domain/stats/types';
import { formatDuration } from '@/presentation/lib/format';

defineProps<{ rows: LeaderboardRow[] }>();
</script>

<template>
  <ol class="space-y-1.5">
    <li
      v-for="row in rows"
      :key="`${row.rank}-${row.displayName}`"
      class="flex items-center gap-3 rounded-xl px-3 py-2 text-sm"
      :class="row.isMe ? 'bg-accent/10 ring-1 ring-accent/30' : 'bg-ink-800/50'"
    >
      <span class="tabular w-6 text-center font-semibold text-ink-400">{{ row.rank }}</span>
      <span class="flex-1 truncate">
        {{ row.displayName }}
        <span v-if="row.isMe" class="ml-1 text-xs text-accent">вы</span>
      </span>
      <span class="tabular font-semibold">{{ formatDuration(row.bestDurationMs) }}</span>
    </li>
  </ol>
</template>
