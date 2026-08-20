<script setup lang="ts">
import { useContainer } from '@/app/providers/container';
import { MIN_SIZE } from '@/domain/game/grid-generator';
import { DEFAULT_CATALOG } from '@/domain/game/mode-catalog';
import type { GameMode } from '@/domain/game/types';
import BaseButton from '@/presentation/components/ui/BaseButton.vue';
import BaseCard from '@/presentation/components/ui/BaseCard.vue';
import SegmentedControl from '@/presentation/components/ui/SegmentedControl.vue';
import ToggleSwitch from '@/presentation/components/ui/ToggleSwitch.vue';
import { useAsync } from '@/presentation/composables/useAsync';
import { useTrainingConfig } from '@/presentation/composables/useTrainingConfig';
import { formatDuration, formatPercent, plural } from '@/presentation/lib/format';
import { computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const { training, statistics } = useContainer();
const { config, preferences, setMode, setSize, toggleFixation } = useTrainingConfig();

const catalog = useAsync(() => training.catalog());
const summary = useAsync((mode: GameMode, size: number) => statistics.summary({ mode, size }));

onMounted(() => {
  void catalog.run();
  void summary.run(config.mode, config.size);
});

// Настройки поменялись — сразу подтягиваем личный рекорд под них
watch(
  () => [config.mode, config.size] as const,
  ([mode, size]) => void summary.run(mode, size),
);

const modes = computed(() => catalog.data.value?.modes ?? DEFAULT_CATALOG.modes);

const modeOptions = computed(() =>
  modes.value.map((mode) => ({ value: mode.id, label: mode.title, hint: mode.hint })),
);

const activeMode = computed(() => modes.value.find((mode) => mode.id === config.mode));

const sizeOptions = computed(() => {
  const max = activeMode.value?.maxSize ?? 9;
  return Array.from({ length: max - MIN_SIZE + 1 }, (_, index) => {
    const size = MIN_SIZE + index;
    return { value: size, label: `${size}×${size}`, hint: `${size * size} эл.` };
  });
});

const best = computed(() => summary.data.value);
</script>

<template>
  <div class="space-y-6">
    <section class="card overflow-hidden">
      <div class="px-6 py-8 sm:px-8">
        <p class="text-xs tracking-[0.2em] text-accent uppercase">Тренажёр внимания</p>
        <h1 class="mt-2 text-3xl font-bold sm:text-4xl">Таблица Шульте</h1>
        <p class="mt-3 max-w-xl text-sm text-ink-300">
          Находите элементы по порядку как можно быстрее, удерживая взгляд в центре. Каждая
          попытка сохраняется: время, точность и реакция на каждом шаге — чтобы прогресс было видно,
          а не казалось.
        </p>
      </div>
    </section>

    <div class="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <BaseCard title="Настройки тренировки" :hint="activeMode?.hint">
        <div class="space-y-5">
          <div>
            <p class="mb-2 text-xs text-ink-400">Режим</p>
            <SegmentedControl
              :options="modeOptions"
              :model-value="config.mode"
              @update:model-value="setMode($event as GameMode)"
            />
          </div>

          <div>
            <p class="mb-2 text-xs text-ink-400">Размер</p>
            <SegmentedControl
              compact
              :options="sizeOptions"
              :model-value="config.size"
              @update:model-value="setSize(Number($event))"
            />
          </div>

          <div class="grid gap-2 sm:grid-cols-2">
            <ToggleSwitch
              :model-value="config.fixation"
              label="Фиксация взгляда"
              hint="Точка в центре, глаза не двигаем"
              @update:model-value="toggleFixation($event)"
            />
            <ToggleSwitch
              v-model="preferences.hideSolved"
              label="Гасить найденные"
              hint="Пройденные ячейки становятся пустыми"
            />
          </div>

          <BaseButton
            variant="primary"
            size="lg"
            block
            @click="router.push({ name: 'play' })"
          >
            Начать тренировку
          </BaseButton>
        </div>
      </BaseCard>

      <BaseCard
        title="Ваш результат"
        :hint="`${activeMode?.title ?? ''} · ${config.size}×${config.size}`"
      >
        <div v-if="best && best.gamesPlayed > 0" class="space-y-4">
          <div>
            <p class="text-xs text-ink-400">Лучшее время</p>
            <p class="tabular text-3xl font-bold text-accent">
              {{ formatDuration(best.bestDurationMs) }}
            </p>
          </div>
          <dl class="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt class="text-xs text-ink-400">Среднее</dt>
              <dd class="tabular font-semibold">{{ formatDuration(best.avgDurationMs) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-ink-400">Точность</dt>
              <dd class="tabular font-semibold">{{ formatPercent(best.avgAccuracy) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-ink-400">Игр</dt>
              <dd class="tabular font-semibold">
                {{ best.gamesPlayed }}
                {{ plural(best.gamesPlayed, ['попытка', 'попытки', 'попыток']) }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-ink-400">Динамика</dt>
              <dd
                class="tabular font-semibold"
                :class="(best.improvementPercent ?? 0) > 0 ? 'text-accent' : 'text-ink-200'"
              >
                <span v-if="best.improvementPercent !== null">
                  {{ best.improvementPercent > 0 ? '+' : '' }}{{ best.improvementPercent }}%
                </span>
                <span v-else>—</span>
              </dd>
            </div>
          </dl>
          <BaseButton :to="{ name: 'stats' }" size="sm" block>Вся статистика</BaseButton>
        </div>

        <p v-else class="text-sm text-ink-400">
          В этом режиме ещё не было попыток. Сыграйте первую — она станет точкой отсчёта.
        </p>
      </BaseCard>
    </div>
  </div>
</template>
