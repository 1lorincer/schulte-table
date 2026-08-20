<script setup lang="ts">
defineProps<{ title: string; description?: string }>();
</script>

<template>
  <div class="flex flex-col items-center gap-2 px-6 py-10 text-center">
    <p class="text-sm font-medium text-ink-200">{{ title }}</p>
    <p v-if="description" class="max-w-sm text-xs text-ink-400">{{ description }}</p>
    <slot />
  </div>
</template>
