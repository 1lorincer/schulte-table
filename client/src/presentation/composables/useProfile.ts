import { useContainer } from '@/app/providers/container';
import type { Profile } from '@/domain/stats/types';
import { ref, shallowRef } from 'vue';

const profile = shallowRef<Profile | null>(null);
const loading = ref(false);

/** Профиль анонимного игрока: грузится один раз на всё приложение. */
export function useProfile() {
  const { profile: service } = useContainer();

  async function load(force = false): Promise<Profile | null> {
    if (profile.value && !force) return profile.value;
    loading.value = true;
    try {
      profile.value = await service.me();
      return profile.value;
    } catch {
      return null;
    } finally {
      loading.value = false;
    }
  }

  async function rename(displayName: string | null) {
    profile.value = await service.rename(displayName);
    return profile.value;
  }

  return { profile, loading, load, rename };
}
