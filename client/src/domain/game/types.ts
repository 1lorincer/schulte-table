/**
 * Доменные типы игры. Ни Vue, ни fetch — только правила предметной области.
 */

export type GameMode = 'CLASSIC' | 'REVERSE' | 'GORBOV' | 'LETTERS';

export type CellGroup = 'black' | 'red';

/** Ячейка сетки. id — её позиция в таблице. */
export interface Cell {
  id: number;
  value: string;
  group: CellGroup;
}

/** Настройки, с которыми игрок начинает тренировку. */
export interface TrainingConfig {
  mode: GameMode;
  size: number;
  /** Фиксация взгляда в центре: подсвечиваем точку и просим не водить глазами */
  fixation: boolean;
}

/** Таблица, выданная источником данных (сервером или локальным адаптером). */
export interface Board {
  id: string;
  mode: GameMode;
  size: number;
  fixation: boolean;
  cells: Cell[];
  /** Правильный порядок обхода: id ячеек по шагам */
  sequence: number[];
  startedAt: string;
}

/** Факт нажатия: что и когда. Оценку даёт домен, а не UI. */
export interface Tap {
  cellId: number;
  atMs: number;
}

export interface TapOutcome {
  correct: boolean;
  /** Ячейка, которую ждали на этом шаге */
  expected: Cell;
  /** Куда нажали */
  actual: Cell;
  /** Таблица пройдена этим нажатием */
  finished: boolean;
  reactionMs: number;
}

export interface RunSnapshot {
  step: number;
  total: number;
  correctTaps: number;
  wrongTaps: number;
  accuracy: number;
  finished: boolean;
}

/** Итог, посчитанный источником данных после отправки нажатий. */
export interface SessionResult {
  id: string;
  mode: GameMode;
  size: number;
  fixation: boolean;
  status: 'FINISHED' | 'ABANDONED' | 'IN_PROGRESS';
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  correctTaps: number;
  wrongTaps: number;
  accuracy: number | null;
  avgReactionMs: number | null;
  bestReactionMs: number | null;
  worstReactionMs: number | null;
  completed: boolean;
  isPersonalBest: boolean;
  previousBestMs: number | null;
}

export interface ModeDescriptor {
  id: GameMode;
  title: string;
  hint: string;
  maxSize: number;
}

export interface ModeCatalog {
  modes: ModeDescriptor[];
  minSize: number;
}
