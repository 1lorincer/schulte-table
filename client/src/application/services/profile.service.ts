import type { Profile } from '@/domain/stats/types';
import type { ProfileGateway } from '../ports/profile-gateway';

export class ProfileService {
  private readonly gateway: ProfileGateway;

  constructor(gateway: ProfileGateway) {
    this.gateway = gateway;
  }

  me(): Promise<Profile> {
    return this.gateway.me();
  }

  rename(displayName: string | null): Promise<Profile> {
    return this.gateway.rename(displayName);
  }
}
