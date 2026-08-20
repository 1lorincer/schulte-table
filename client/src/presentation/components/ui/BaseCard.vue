<script setup lang="ts">
defineProps<{ title?: string; hint?: string; padded?: boolean }>();
</script>

<template>
  <section class="card">
    <header
      v-if="title || $slots.actions"
      class="flex items-start justify-between gap-4 border-b border-ink-700/60 px-5 py-4"
    >
      <div>
        <h2 class="text-sm font-semibold tracking-wide text-ink-50 uppercase">{{ title }}</h2>
        <p v-if="hint" class="mt-1 text-xs text-ink-400">{{ hint }}</p>
      </div>
      <slot name="actions" />
    </header>
    <div :class="padded === false ? '' : 'p-5'">
      <slot />
    </div>
  </section>
</template>
