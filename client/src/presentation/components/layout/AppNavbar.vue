<script setup lang="ts">
import { useContainer } from '@/app/providers/container';
import { useProfile } from '@/presentation/composables/useProfile';
import { onMounted } from 'vue';
import { RouterLink } from 'vue-router';

const { transport } = useContainer();
const { profile, load } = useProfile();

onMounted(() => void load());

const LINKS = [
  { name: 'home', label: 'Настройки' },
  { name: 'play', label: 'Тренировка' },
  { name: 'stats', label: 'Статистика' },
] as const;
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-ink-800/80 bg-ink-950/80 backdrop-blur">
    <div class="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4">
      <RouterLink :to="{ name: 'home' }" class="focus-ring flex items-center gap-2 rounded-lg font-semibold">
        <span class="grid h-7 w-7 place-items-center rounded-lg bg-accent text-sm text-ink-950">Ш</span>
        <span class="hidden sm:inline">Таблица Шульте</span>
      </RouterLink>

      <nav class="ml-auto flex items-center gap-1">
        <RouterLink
          v-for="link in LINKS"
          :key="link.name"
          :to="{ name: link.name }"
          class="focus-ring rounded-lg px-3 py-1.5 text-sm text-ink-300 transition hover:bg-ink-800 hover:text-ink-50"
          active-class="bg-ink-800 text-ink-50"
        >
          {{ link.label }}
        </RouterLink>
      </nav>

      <span
        v-if="transport === 'local'"
        class="rounded-full bg-amber-400/15 px-2.5 py-1 text-[11px] font-medium text-amber-300"
        title="Сервер недоступен: играем на локальном адаптере, результаты лежат в браузере"
      >
        офлайн
      </span>
      <span
        v-else-if="profile"
        class="hidden rounded-full bg-ink-800 px-2.5 py-1 text-[11px] text-ink-300 sm:inline"
        :title="`Анонимная сессия ${profile.id}`"
      >
        {{ profile.displayName ?? `аноним ${profile.id.slice(0, 4)}` }}
      </span>
    </div>
  </header>
</template>
