import type { ModeCatalog } from './types';

/** Запасной справочник режимов: используется, пока (или если) сервер недоступен. */
export const DEFAULT_CATALOG: ModeCatalog = {
  minSize: 3,
  modes: [
    { id: 'CLASSIC', title: 'Классическая', hint: 'Числа от 1 до N² по возрастанию', maxSize: 9 },
    { id: 'REVERSE', title: 'Обратная', hint: 'Числа по убыванию, от N² к 1', maxSize: 9 },
    { id: 'GORBOV', title: 'Красно-чёрная', hint: 'Чёрные вверх, красные вниз, попеременно', maxSize: 9 },
    { id: 'LETTERS', title: 'Буквенная', hint: 'Буквы русского алфавита по порядку', maxSize: 5 },
  ],
};
