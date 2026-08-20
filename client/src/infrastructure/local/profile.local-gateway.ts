import type { ProfileGateway } from '@/application/ports/profile-gateway';
import type { Profile } from '@/domain/stats/types';
import type { LocalStore } from './local-store';

export class LocalProfileGateway implements ProfileGateway {
  private readonly store: LocalStore;

  constructor(store: LocalStore) {
    this.store = store;
  }

  async me(): Promise<Profile> {
    const profile = this.store.profile();
    return {
      ...profile,
      lastSeenAt: new Date().toISOString(),
      gamesPlayed: this.store.sessions().filter((row) => row.status === 'FINISHED').length,
    };
  }

  async rename(displayName: string | null): Promise<Profile> {
    const profile = this.store.profile();
    const trimmed = displayName?.trim();
    this.store.saveProfile({ ...profile, displayName: trimmed ? trimmed : null });
    return this.me();
  }
}
