<script setup lang="ts">
defineProps<{ modelValue: boolean; label: string; hint?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="modelValue"
    class="focus-ring flex w-full items-center justify-between gap-4 rounded-2xl border border-ink-700/70 bg-ink-900/60 px-4 py-3 text-left transition hover:border-ink-600"
    @click="emit('update:modelValue', !modelValue)"
  >
    <span>
      <span class="block text-sm font-medium text-ink-50">{{ label }}</span>
      <span v-if="hint" class="mt-0.5 block text-xs text-ink-400">{{ hint }}</span>
    </span>
    <span
      class="relative h-6 w-11 shrink-0 rounded-full transition"
      :class="modelValue ? 'bg-accent' : 'bg-ink-700'"
    >
      <span
        class="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all"
        :class="modelValue ? 'left-5.5' : 'left-0.5'"
      />
    </span>
  </button>
</template>
