import { useContainer } from '@/app/providers/container';
import { SessionRun } from '@/domain/game/session-run';
import type { Board, Cell, RunSnapshot, SessionResult, TrainingConfig } from '@/domain/game/types';
import { computed, onScopeDispose, ref, shallowRef } from 'vue';

export type Phase = 'idle' | 'loading' | 'countdown' | 'running' | 'saving' | 'finished' | 'error';

const COUNTDOWN_FROM = 3;
const WRONG_FLASH_MS = 320;

/**
 * Связывает доменное прохождение (SessionRun) с реактивностью Vue:
 * секундомер, обратный отсчёт, подсветка ошибки и отправка результата.
 */
export function useTrainingSession() {
  const { training } = useContainer();

  const phase = ref<Phase>('idle');
  const error = ref<string | null>(null);
  const countdown = ref(COUNTDOWN_FROM);
  const elapsedMs = ref(0);
  const board = shallowRef<Board | null>(null);
  const target = shallowRef<Cell | null>(null);
  const upcoming = shallowRef<Cell | null>(null);
  const result = shallowRef<SessionResult | null>(null);
  const wrongCellId = ref<number | null>(null);
  const solvedIds = ref<number[]>([]);
  const snapshot = ref<RunSnapshot>({
    step: 0,
    total: 0,
    correctTaps: 0,
    wrongTaps: 0,
    accuracy: 1,
    finished: false,
  });

  let run: SessionRun | null = null;
  let startedAt = 0;
  let frame = 0;
  let countdownTimer: ReturnType<typeof setInterval> | null = null;
  let wrongTimer: ReturnType<typeof setTimeout> | null = null;

  const progress = computed(() =>
    snapshot.value.total === 0 ? 0 : snapshot.value.step / snapshot.value.total,
  );
  const isPlayable = computed(() => phase.value === 'running');

  function stopClock() {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  function tick() {
    elapsedMs.value = performance.now() - startedAt;
    frame = requestAnimationFrame(tick);
  }

  function clearTimers() {
    stopClock();
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    if (wrongTimer) {
      clearTimeout(wrongTimer);
      wrongTimer = null;
    }
  }

  function syncFromRun() {
    if (!run) return;
    target.value = run.target;
    upcoming.value = run.upcoming;
    snapshot.value = run.snapshot();
  }

  async function start(config: TrainingConfig) {
    clearTimers();
    phase.value = 'loading';
    error.value = null;
    result.value = null;
    solvedIds.value = [];
    elapsedMs.value = 0;
    wrongCellId.value = null;

    try {
      run = await training.begin(config);
    } catch (cause) {
      phase.value = 'error';
      error.value = cause instanceof Error ? cause.message : 'Не удалось начать тренировку';
      return;
    }

    board.value = run.board;
    syncFromRun();

    countdown.value = COUNTDOWN_FROM;
    phase.value = 'countdown';
    countdownTimer = setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0) {
        clearTimers();
        phase.value = 'running';
        startedAt = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }, 700);
  }

  function tap(cellId: number) {
    if (!run || phase.value !== 'running') return;

    // Округляем: наружу (в API) время уходит целыми миллисекундами
    const outcome = run.tap(cellId, Math.round(performance.now() - startedAt));
    if (!outcome) return;

    if (outcome.correct) {
      solvedIds.value = [...solvedIds.value, cellId];
    } else {
      wrongCellId.value = cellId;
      if (wrongTimer) clearTimeout(wrongTimer);
      wrongTimer = setTimeout(() => (wrongCellId.value = null), WRONG_FLASH_MS);
    }

    syncFromRun();

    if (outcome.finished) {
      void submit();
    }
  }

  async function submit() {
    if (!run) return;
    stopClock();
    elapsedMs.value = run.durationMs;
    phase.value = 'saving';
    try {
      result.value = await training.complete(run);
      phase.value = 'finished';
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Не удалось сохранить результат';
      phase.value = 'error';
    }
  }

  /** Уйти со страницы, не доиграв: помечаем сессию брошенной. */
  async function quit() {
    clearTimers();
    const current = run;
    run = null;
    phase.value = 'idle';
    if (current && !current.finished) {
      await training.cancel(current);
    }
  }

  onScopeDispose(() => {
    clearTimers();
    if (run && !run.finished) {
      void training.cancel(run);
    }
  });

  return {
    phase,
    error,
    countdown,
    elapsedMs,
    board,
    target,
    upcoming,
    result,
    snapshot,
    progress,
    solvedIds,
    wrongCellId,
    isPlayable,
    start,
    tap,
    quit,
  };
}
