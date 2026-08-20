import { maxSizeForMode, MIN_SIZE } from '@/domain/game/grid-generator';
import type { GameMode, TrainingConfig } from '@/domain/game/types';
import { reactive, watch } from 'vue';

const STORAGE_KEY = 'schulte:config';
const PREFS_KEY = 'schulte:prefs';

/** Чисто визуальные предпочтения — на сервер не уходят. */
export interface Preferences {
  /** Гасить уже найденные ячейки */
  hideSolved: boolean;
  /** Показывать подсказку «следующая цель» */
  showNextHint: boolean;
}

const DEFAULT_PREFS: Preferences = { hideSolved: false, showNextHint: true };

function loadPrefs(): Preferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Preferences>) } : { ...DEFAULT_PREFS };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

const DEFAULTS: TrainingConfig = { mode: 'CLASSIC', size: 5, fixation: false };

function load(): TrainingConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<TrainingConfig>;
    const mode = (parsed.mode ?? DEFAULTS.mode) as GameMode;
    const size = Math.min(Math.max(parsed.size ?? DEFAULTS.size, MIN_SIZE), maxSizeForMode(mode));
    return { mode, size, fixation: Boolean(parsed.fixation) };
  } catch {
    return { ...DEFAULTS };
  }
}

/** Одни настройки на всё приложение, переживают перезагрузку страницы. */
const config = reactive<TrainingConfig>(load());
const preferences = reactive<Preferences>(loadPrefs());

watch(
  config,
  (value) => localStorage.setItem(STORAGE_KEY, JSON.stringify(value)),
  { deep: true },
);

watch(
  preferences,
  (value) => localStorage.setItem(PREFS_KEY, JSON.stringify(value)),
  { deep: true },
);

export function useTrainingConfig() {
  function setMode(mode: GameMode) {
    config.mode = mode;
    // Буквенная таблица короче — подрезаем размер, если он больше алфавита
    config.size = Math.min(config.size, maxSizeForMode(mode));
  }

  function setSize(size: number) {
    config.size = Math.min(Math.max(size, MIN_SIZE), maxSizeForMode(config.mode));
  }

  function toggleFixation(value?: boolean) {
    config.fixation = value ?? !config.fixation;
  }

  return { config, preferences, setMode, setSize, toggleFixation };
}
