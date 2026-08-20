<script setup lang="ts">
import CountdownOverlay from '@/presentation/components/game/CountdownOverlay.vue';
import GameHud from '@/presentation/components/game/GameHud.vue';
import ResultDialog from '@/presentation/components/game/ResultDialog.vue';
import SchulteBoard from '@/presentation/components/game/SchulteBoard.vue';
import BaseButton from '@/presentation/components/ui/BaseButton.vue';
import { useTrainingConfig } from '@/presentation/composables/useTrainingConfig';
import { useTrainingSession } from '@/presentation/composables/useTrainingSession';
import { modeTitle } from '@/presentation/lib/format';
import { onBeforeUnmount, onMounted } from 'vue';
import { onBeforeRouteLeave, useRouter } from 'vue-router';

const router = useRouter();
const { config, preferences } = useTrainingConfig();
const session = useTrainingSession();

const {
  phase,
  error,
  countdown,
  elapsedMs,
  board,
  target,
  upcoming,
  result,
  snapshot,
  progress,
  solvedIds,
  wrongCellId,
  isPlayable,
} = session;

function play() {
  void session.start({ ...config });
}

onMounted(play);

// Уход со страницы посреди таблицы — сессия закрывается как брошенная
onBeforeRouteLeave(async () => {
  await session.quit();
});

onBeforeUnmount(() => {
  void session.quit();
});

function onKey(event: KeyboardEvent) {
  if (event.key === 'r' || event.key === 'R' || event.key === 'к' || event.key === 'К') {
    play();
  }
}

onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <div class="space-y-5">
    <GameHud
      v-if="board"
      :mode="board.mode"
      :size="board.size"
      :elapsed-ms="elapsedMs"
      :snapshot="snapshot"
      :progress="progress"
      :target="target"
      :upcoming="preferences.showNextHint ? upcoming : null"
      :hidden="phase === 'countdown'"
    />

    <div class="relative">
      <SchulteBoard
        v-if="board"
        :board="board"
        :solved-ids="solvedIds"
        :wrong-cell-id="wrongCellId"
        :disabled="!isPlayable"
        :fixation="board.fixation"
        :hide-solved="preferences.hideSolved"
        @tap="session.tap"
      />

      <div v-else-if="phase === 'loading'" class="grid h-64 place-items-center text-sm text-ink-400">
        Готовим таблицу…
      </div>

      <CountdownOverlay v-if="phase === 'countdown'" :value="countdown" :fixation="config.fixation" />

      <div
        v-if="phase === 'saving'"
        class="absolute inset-0 z-10 grid place-items-center rounded-2xl bg-ink-950/60 text-sm text-ink-200 backdrop-blur-sm"
      >
        Сохраняем результат…
      </div>
    </div>

    <div v-if="error" class="card border-danger/40 bg-danger/10 px-5 py-4 text-sm text-danger">
      {{ error }}
      <BaseButton variant="danger" size="sm" class="mt-3" @click="play">Попробовать снова</BaseButton>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-xs text-ink-400">
        {{ modeTitle(config.mode) }} · {{ config.size }}×{{ config.size }}
        <span v-if="config.fixation"> · с фиксацией взгляда</span>
        <span class="ml-2 hidden sm:inline">Клавиша R — начать заново</span>
      </p>
      <div class="flex gap-2">
        <BaseButton size="sm" @click="play">Заново</BaseButton>
        <BaseButton variant="ghost" size="sm" @click="router.push({ name: 'home' })">
          К настройкам
        </BaseButton>
      </div>
    </div>

    <ResultDialog
      v-if="phase === 'finished' && result"
      :result="result"
      @again="play"
      @close="router.push({ name: 'home' })"
    />
  </div>
</template>
