<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, type RouteLocationRaw } from 'vue-router';

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    to?: RouteLocationRaw;
    disabled?: boolean;
    block?: boolean;
  }>(),
  { variant: 'secondary', size: 'md' },
);

const VARIANTS = {
  primary: 'bg-accent text-ink-950 hover:bg-accent-strong shadow-lg shadow-accent/20',
  secondary: 'bg-ink-800 text-ink-50 hover:bg-ink-700 border border-ink-700',
  ghost: 'text-ink-200 hover:text-ink-50 hover:bg-ink-800/70',
  danger: 'bg-danger/15 text-danger hover:bg-danger/25 border border-danger/40',
} as const;

const SIZES = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
} as const;

const classes = computed(() => [
  'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition focus-ring',
  VARIANTS[props.variant],
  SIZES[props.size],
  props.block ? 'w-full' : '',
  props.disabled ? 'pointer-events-none opacity-40' : '',
]);
</script>

<template>
  <RouterLink v-if="to" :to="to" :class="classes">
    <slot />
  </RouterLink>
  <button v-else type="button" :class="classes" :disabled="disabled">
    <slot />
  </button>
</template>
