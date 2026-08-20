<script setup lang="ts" generic="T extends string | number">
defineProps<{
  options: { value: T; label: string; hint?: string; disabled?: boolean }[];
  modelValue: T;
  compact?: boolean;
}>();

const emit = defineEmits<{ 'update:modelValue': [value: T] }>();
</script>

<template>
  <div
    class="flex flex-wrap gap-1 rounded-2xl border border-ink-700/70 bg-ink-900/60 p-1"
    role="tablist"
  >
    <button
      v-for="option in options"
      :key="String(option.value)"
      type="button"
      role="tab"
      :aria-selected="option.value === modelValue"
      :disabled="option.disabled"
      class="focus-ring flex-1 rounded-xl px-3 text-sm transition disabled:cursor-not-allowed disabled:opacity-30"
      :class="[
        compact ? 'py-1.5' : 'py-2.5',
        option.value === modelValue
          ? 'bg-accent font-semibold text-ink-950'
          : 'text-ink-200 hover:bg-ink-800',
      ]"
      @click="emit('update:modelValue', option.value)"
    >
      <span class="block whitespace-nowrap">{{ option.label }}</span>
      <span
        v-if="option.hint && !compact"
        class="mt-0.5 block text-[11px] font-normal opacity-70"
        :class="option.value === modelValue ? 'text-ink-950/70' : 'text-ink-400'"
      >
        {{ option.hint }}
      </span>
    </button>
  </div>
</template>
