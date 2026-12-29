import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import type { ReactNode } from 'react';

// Mock crypto module
vi.mock('../lib/crypto', () => ({
  initCrypto: vi.fn(() => Promise.resolve()),
  isUnlocked: vi.fn(() => false),
  lock: vi.fn(),
  unlock: vi.fn(() => Promise.resolve(true)),
  createVault: vi.fn(() => Promise.resolve()),
  changePassword: vi.fn(() => Promise.resolve(true)),
}));

// Mock db module
vi.mock('../lib/db', () => ({
  hasExistingVault: vi.fn(() => Promise.resolve(false)),
  getSettings: vi.fn(() =>
    Promise.resolve({
      id: 'primary',
      sessionTimeout: 15 * 60 * 1000,
      periodReminderEnabled: false,
      periodReminderDays: 3,
    })
  ),
  updateSettings: vi.fn(() => Promise.resolve()),
}));

import * as crypto from '../lib/crypto';
import * as db from '../lib/db';

const wrapper = ({ children }: { children: ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(crypto.isUnlocked).mockReturnValue(false);
    vi.mocked(db.hasExistingVault).mockResolvedValue(false);
  });

  async function renderAuth() {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    return result;
  }

  describe('initialization', () => {
    it('should initialize crypto and check for existing vault', async () => {
      vi.mocked(db.hasExistingVault).mockResolvedValue(true);
      const result = await renderAuth();

      expect(crypto.initCrypto).toHaveBeenCalled();
      expect(db.hasExistingVault).toHaveBeenCalled();
      expect(result.current.hasVault).toBe(true);
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('unlock', () => {
    it('unlocks without persisting an unlock timestamp', async () => {
      vi.mocked(crypto.unlock).mockResolvedValue(true);

      const result = await renderAuth();

      await act(async () => {
        await expect(result.current.unlock('password123')).resolves.toBe(true);
      });

      expect(crypto.unlock).toHaveBeenCalledWith('password123');
      expect(result.current.isAuthenticated).toBe(true);
      expect(db.updateSettings).not.toHaveBeenCalledWith(
        expect.objectContaining({ lastUnlockedAt: expect.anything() })
      );
    });

    it('stays locked when the password is rejected', async () => {
      vi.mocked(crypto.unlock).mockResolvedValueOnce(false);
      const result = await renderAuth();

      await act(async () => {
        await expect(result.current.unlock('wrongpassword')).resolves.toBe(false);
      });

      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('lock', () => {
    it('locks an unlocked session and stays locked on repeated requests', async () => {
      vi.mocked(crypto.isUnlocked).mockReturnValue(true);
      const result = await renderAuth();
      expect(result.current.isAuthenticated).toBe(true);

      act(() => {
        result.current.lock();
      });

      expect(crypto.lock).toHaveBeenCalled();
      expect(result.current.isAuthenticated).toBe(false);

      act(() => result.current.lock());
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('createNewVault', () => {
    it('creates an unlocked vault without persisting an unlock timestamp', async () => {
      const result = await renderAuth();

      await act(async () => {
        await result.current.createNewVault('newpassword');
      });

      expect(crypto.createVault).toHaveBeenCalledWith('newpassword');
      expect(result.current.hasVault).toBe(true);
      expect(result.current.isAuthenticated).toBe(true);
      expect(db.updateSettings).not.toHaveBeenCalledWith(
        expect.objectContaining({ lastUnlockedAt: expect.anything() })
      );
    });
  });

  describe('changePassword', () => {
    it('should call crypto changePassword', async () => {
      const result = await renderAuth();

      await act(async () => {
        await expect(result.current.changePassword('current', 'newpassword')).resolves.toBe(true);
      });

      expect(crypto.changePassword).toHaveBeenCalledWith('current', 'newpassword');
    });
  });

  describe('useAuth hook', () => {
    it('should throw when used outside AuthProvider', () => {
      // Suppress console.error for this test
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => {
        renderHook(() => useAuth());
      }).toThrow('useVault must be used within a VaultProvider');

      spy.mockRestore();
    });
  });
});
