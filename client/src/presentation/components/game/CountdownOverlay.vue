<script setup lang="ts">
defineProps<{ value: number; fixation?: boolean }>();
</script>

<template>
  <div
    class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-2xl bg-ink-950/80 backdrop-blur-sm"
  >
    <p :key="value" class="pop text-7xl font-bold text-accent">{{ value }}</p>
    <p class="text-sm text-ink-300">
      {{ fixation ? 'Смотрим в центр таблицы и не двигаем глазами' : 'Приготовьтесь' }}
    </p>
  </div>
</template>

<style scoped>
.pop {
  animation: pop 0.6s ease-out;
}

@keyframes pop {
  from {
    opacity: 0;
    transform: scale(0.6);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
