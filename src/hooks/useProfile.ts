import { useState, useEffect, useCallback } from 'react';
import { useServices } from '../services/ServicesContext';
import type { UserProfile } from '../lib/types';

type NewProfile = Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>;

const DEFAULT_PROFILE: NewProfile = {
  weekStartsOn: 0,
  averageCycleLength: 28,
  averagePeriodLength: 5,
};

function withDefaults(data: Partial<UserProfile>): UserProfile {
  const now = Date.now();
  return { id: 'primary', ...DEFAULT_PROFILE, ...data, createdAt: now, updatedAt: now };
}

export function useProfile() {
  const { profile: profiles } = useServices();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // A failed read must surface as `error`, never as "no profile".
  const refresh = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      setProfile(await profiles.get());
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load profile'));
    } finally {
      setIsLoading(false);
    }
  }, [profiles]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createProfile = useCallback(
    async (data: NewProfile, lastPeriodStart?: number): Promise<void> => {
      const created = withDefaults(data);
      await profiles.save(created, lastPeriodStart);
      setProfile(created);
    },
    [profiles]
  );

  const updateProfile = useCallback(
    async (data: Partial<UserProfile>): Promise<void> => {
      const updated = profile ? { ...profile, ...data, updatedAt: Date.now() } : withDefaults(data);
      await profiles.save(updated);
      setProfile(updated);
    },
    [profile, profiles]
  );

  return {
    profile,
    isLoading,
    error,
    hasCompletedSetup: profile !== null,
    updateProfile,
    createProfile,
    refresh,
  };
}
