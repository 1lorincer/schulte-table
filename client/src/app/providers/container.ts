import { ProfileService } from '@/application/services/profile.service';
import { StatisticsService } from '@/application/services/statistics.service';
import { TrainingService } from '@/application/services/training.service';
import type { GameGateway } from '@/application/ports/game-gateway';
import type { ProfileGateway } from '@/application/ports/profile-gateway';
import type { StatsGateway } from '@/application/ports/stats-gateway';
import { HttpGameGateway } from '@/infrastructure/http/game.http-gateway';
import { httpClient } from '@/infrastructure/http/http-client';
import { HttpProfileGateway } from '@/infrastructure/http/profile.http-gateway';
import { HttpStatsGateway } from '@/infrastructure/http/stats.http-gateway';
import { LocalGameGateway } from '@/infrastructure/local/game.local-gateway';
import { localStore } from '@/infrastructure/local/local-store';
import { LocalProfileGateway } from '@/infrastructure/local/profile.local-gateway';
import { LocalStatsGateway } from '@/infrastructure/local/stats.local-gateway';
import { inject, ref, type App, type InjectionKey, type Ref } from 'vue';

/** Какой адаптер сейчас подключён к портам. */
export type Transport = 'http' | 'local';

export interface AppContainer {
  training: TrainingService;
  statistics: StatisticsService;
  profile: ProfileService;
  transport: Ref<Transport>;
  switchTo(transport: Transport): void;
  /** Проверяет живой ли бэкенд и при неудаче уводит приложение в локальный режим. */
  detect(): Promise<Transport>;
}

/**
 * Прокси, который на каждом вызове берёт актуальную реализацию порта.
 * Благодаря ему источник данных переключается на лету, а сервисы приложения
 * ничего об этом не знают.
 */
function switchable<T extends object>(pick: () => T): T {
  return new Proxy({} as T, {
    get(_target, property) {
      const active = pick() as Record<string | symbol, unknown>;
      const value = active[property];
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(active) : value;
    },
  });
}

export function createContainer(): AppContainer {
  const transport = ref<Transport>('http');

  const game: Record<Transport, GameGateway> = {
    http: new HttpGameGateway(httpClient),
    local: new LocalGameGateway(localStore),
  };
  const stats: Record<Transport, StatsGateway> = {
    http: new HttpStatsGateway(httpClient),
    local: new LocalStatsGateway(localStore),
  };
  const profile: Record<Transport, ProfileGateway> = {
    http: new HttpProfileGateway(httpClient),
    local: new LocalProfileGateway(localStore),
  };

  const container: AppContainer = {
    training: new TrainingService(switchable(() => game[transport.value])),
    statistics: new StatisticsService(switchable(() => stats[transport.value])),
    profile: new ProfileService(switchable(() => profile[transport.value])),
    transport,
    switchTo(next) {
      transport.value = next;
    },
    async detect() {
      try {
        await profile.http.me();
        transport.value = 'http';
      } catch {
        transport.value = 'local';
      }
      return transport.value;
    },
  };

  return container;
}

export const CONTAINER: InjectionKey<AppContainer> = Symbol('schulte.container');

export function installContainer(app: App, container = createContainer()): AppContainer {
  app.provide(CONTAINER, container);
  return container;
}

export function useContainer(): AppContainer {
  const container = inject(CONTAINER);
  if (!container) {
    throw new Error('Контейнер не установлен: вызовите installContainer(app)');
  }
  return container;
}
