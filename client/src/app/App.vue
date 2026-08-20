<script setup lang="ts">
import AppNavbar from '@/presentation/components/layout/AppNavbar.vue';
import { RouterView } from 'vue-router';
</script>

<template>
  <div class="flex min-h-full flex-col">
    <AppNavbar />

    <main class="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
      <RouterView v-slot="{ Component }">
        <Transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0 translate-y-1"
          leave-active-class="transition duration-100 ease-in"
          leave-to-class="opacity-0"
          mode="out-in"
        >
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <footer class="border-t border-ink-800/70 px-4 py-4 text-center text-xs text-ink-400">
      Тренировка периферийного зрения и внимания · результаты сохраняются автоматически
    </footer>
  </div>
</template>
