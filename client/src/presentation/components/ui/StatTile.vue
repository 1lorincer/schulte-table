<script setup lang="ts">
defineProps<{
  label: string;
  value: string;
  caption?: string;
  tone?: 'default' | 'accent' | 'danger';
}>();
</script>

<template>
  <div class="card px-4 py-3">
    <p class="text-[11px] tracking-wider text-ink-400 uppercase">{{ label }}</p>
    <p
      class="tabular mt-1 text-2xl font-semibold"
      :class="{
        'text-accent': tone === 'accent',
        'text-danger': tone === 'danger',
        'text-ink-50': !tone || tone === 'default',
      }"
    >
      {{ value }}
    </p>
    <p v-if="caption" class="mt-1 text-xs text-ink-400">{{ caption }}</p>
  </div>
</template>
