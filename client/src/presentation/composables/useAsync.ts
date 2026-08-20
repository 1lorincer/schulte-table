import { ref, shallowRef, type Ref, type ShallowRef } from 'vue';

export interface AsyncResource<T, A extends unknown[]> {
  data: ShallowRef<T | null>;
  error: Ref<string | null>;
  loading: Ref<boolean>;
  run: (...args: A) => Promise<T | null>;
}

/**
 * Однообразная обёртка над асинхронным сценарием: состояние загрузки,
 * текст ошибки и защита от гонки устаревших ответов.
 */
export function useAsync<T, A extends unknown[] = []>(
  task: (...args: A) => Promise<T>,
): AsyncResource<T, A> {
  const data = shallowRef<T | null>(null);
  const error = ref<string | null>(null);
  const loading = ref(false);
  let ticket = 0;

  async function run(...args: A): Promise<T | null> {
    const current = ++ticket;
    loading.value = true;
    error.value = null;
    try {
      const result = await task(...args);
      if (current === ticket) {
        data.value = result;
      }
      return result;
    } catch (cause) {
      if (current === ticket) {
        error.value = cause instanceof Error ? cause.message : 'Что-то пошло не так';
      }
      return null;
    } finally {
      if (current === ticket) {
        loading.value = false;
      }
    }
  }

  return { data, error, loading, run };
}
