import type { SessionRow } from '@/domain/stats/types';

const SESSIONS_KEY = 'schulte:sessions';
const PROFILE_KEY = 'schulte:profile';

interface StoredProfile {
  id: string;
  displayName: string | null;
  createdAt: string;
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `local-${Math.random().toString(36).slice(2)}-${String(performance.now()).replace('.', '')}`;
}

/**
 * Общее хранилище локальных адаптеров: те же записи, что легли бы в Postgres,
 * только в localStorage.
 */
export class LocalStore {
  readonly newId = newId;

  sessions(): SessionRow[] {
    try {
      const raw = localStorage.getItem(SESSIONS_KEY);
      return raw ? (JSON.parse(raw) as SessionRow[]) : [];
    } catch {
      return [];
    }
  }

  save(row: SessionRow): void {
    const rows = this.sessions().filter((item) => item.id !== row.id);
    rows.push(row);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(rows));
  }

  clear(): number {
    const count = this.sessions().length;
    localStorage.removeItem(SESSIONS_KEY);
    return count;
  }

  profile(): StoredProfile {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (raw) {
        return JSON.parse(raw) as StoredProfile;
      }
    } catch {
      // испорченный JSON — просто заводим профиль заново
    }
    const created: StoredProfile = {
      id: newId(),
      displayName: null,
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(created));
    return created;
  }

  saveProfile(profile: StoredProfile): void {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  }
}

export const localStore = new LocalStore();
