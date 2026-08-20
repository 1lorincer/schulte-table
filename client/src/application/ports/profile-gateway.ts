import type { Profile } from '@/domain/stats/types';

/** Порт: кто играет. В HTTP-адаптере это анонимная cookie-сессия. */
export interface ProfileGateway {
  me(): Promise<Profile>;
  rename(displayName: string | null): Promise<Profile>;
}
