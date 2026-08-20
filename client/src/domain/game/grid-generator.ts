import type { Board, Cell, GameMode, TrainingConfig } from './types';

/**
 * Генерация таблицы по тем же правилам, что и на сервере.
 * Нужна локальному адаптеру, когда бэкенд недоступен.
 */

export const RU_LETTERS = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');

export const MIN_SIZE = 3;
export const MAX_SIZE = 9;

export function maxSizeForMode(mode: GameMode): number {
  return mode === 'LETTERS' ? Math.floor(Math.sqrt(RU_LETTERS.length)) : MAX_SIZE;
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

type OrderedItem = Pick<Cell, 'value' | 'group'>;

function buildOrder(mode: GameMode, total: number): OrderedItem[] {
  switch (mode) {
    case 'CLASSIC':
      return Array.from({ length: total }, (_, i) => ({ value: String(i + 1), group: 'black' as const }));
    case 'REVERSE':
      return Array.from({ length: total }, (_, i) => ({ value: String(total - i), group: 'black' as const }));
    case 'LETTERS':
      return RU_LETTERS.slice(0, total).map((letter) => ({ value: letter, group: 'black' as const }));
    case 'GORBOV': {
      const blackCount = Math.ceil(total / 2);
      const redCount = total - blackCount;
      const order: OrderedItem[] = [];
      for (let i = 0; i < blackCount; i++) {
        order.push({ value: String(i + 1), group: 'black' });
        if (i < redCount) {
          order.push({ value: String(redCount - i), group: 'red' });
        }
      }
      return order;
    }
  }
}

export function generateBoard(config: TrainingConfig, id: string): Board {
  const total = config.size * config.size;
  const ordered = buildOrder(config.mode, total);
  const positions = shuffle(Array.from({ length: total }, (_, i) => i));

  const cells = new Array<Cell>(total);
  const sequence: number[] = [];

  ordered.forEach((item, step) => {
    const position = positions[step];
    cells[position] = { id: position, value: item.value, group: item.group };
    sequence.push(position);
  });

  return {
    id,
    mode: config.mode,
    size: config.size,
    fixation: config.fixation,
    cells,
    sequence,
    startedAt: new Date().toISOString(),
  };
}
