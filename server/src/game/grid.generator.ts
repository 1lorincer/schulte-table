import { BadRequestException } from '@nestjs/common';
import { GameMode } from '@prisma/client';

export type CellGroup = 'black' | 'red';

/** Ячейка сетки. id — позиция в сетке (индекс в массиве cells). */
export interface Cell {
  id: number;
  value: string;
  group: CellGroup;
}

export interface GeneratedGrid {
  cells: Cell[];
  /** Правильный порядок обхода: id ячеек по шагам */
  sequence: number[];
}

const RU_LETTERS = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');

export const MIN_SIZE = 3;
export const MAX_SIZE = 9;

/** Буквенная таблица ограничена длиной алфавита. */
export function maxSizeForMode(mode: GameMode): number {
  if (mode === GameMode.LETTERS) {
    return Math.floor(Math.sqrt(RU_LETTERS.length));
  }
  return MAX_SIZE;
}

export function assertPlayable(mode: GameMode, size: number): void {
  const max = maxSizeForMode(mode);
  if (!Number.isInteger(size) || size < MIN_SIZE || size > max) {
    throw new BadRequestException(
      `Размер для режима ${mode} должен быть целым числом от ${MIN_SIZE} до ${max}`,
    );
  }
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

/** Порядок, в котором элементы нужно нажимать. */
function buildOrder(mode: GameMode, total: number): OrderedItem[] {
  switch (mode) {
    case GameMode.CLASSIC:
      return Array.from({ length: total }, (_, i) => ({ value: String(i + 1), group: 'black' as const }));

    case GameMode.REVERSE:
      return Array.from({ length: total }, (_, i) => ({ value: String(total - i), group: 'black' as const }));

    case GameMode.LETTERS:
      return RU_LETTERS.slice(0, total).map((letter) => ({ value: letter, group: 'black' as const }));

    case GameMode.GORBOV: {
      // Чёрные по возрастанию, красные по убыванию, попеременно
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

    default: {
      const exhaustive: never = mode;
      throw new BadRequestException(`Неизвестный режим: ${String(exhaustive)}`);
    }
  }
}

export function generateGrid(mode: GameMode, size: number): GeneratedGrid {
  assertPlayable(mode, size);

  const total = size * size;
  const ordered = buildOrder(mode, total);
  const positions = shuffle(Array.from({ length: total }, (_, i) => i));

  const cells = new Array<Cell>(total);
  const sequence: number[] = [];

  ordered.forEach((item, step) => {
    const position = positions[step];
    cells[position] = { id: position, value: item.value, group: item.group };
    sequence.push(position);
  });

  return { cells, sequence };
}
