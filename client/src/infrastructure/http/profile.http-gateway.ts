import type { ProfileGateway } from '@/application/ports/profile-gateway';
import type { Profile } from '@/domain/stats/types';
import type { HttpClient } from './http-client';

export class HttpProfileGateway implements ProfileGateway {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  me(): Promise<Profile> {
    return this.http.get<Profile>('/me');
  }

  rename(displayName: string | null): Promise<Profile> {
    return this.http.patch<Profile>('/me', { displayName: displayName ?? undefined });
  }
}
