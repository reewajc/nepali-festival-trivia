import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AdminState {
  token: string | null;
  userId: string | null;
  role: string | null;
  expiresAt: number | null;
  
  setAuth: (token: string, userId: string, role: string, expiresIn: number) => void;
  clearAuth: () => void;
  isAuthenticated: () => boolean;
}

export const useAdminStore = create<AdminState>()(
  persist(
    (set, get) => ({
      token: null,
      userId: null,
      role: null,
      expiresAt: null,

      setAuth: (token: string, userId: string, role: string, expiresIn: number) => {
        const expiresAt = Date.now() + expiresIn * 1000;
        set({ token, userId, role, expiresAt });
      },

      clearAuth: () => {
        set({ token: null, userId: null, role: null, expiresAt: null });
      },

      isAuthenticated: () => {
        const state = get();
        if (!state.token || !state.expiresAt) return false;
        return Date.now() < state.expiresAt;
      },
    }),
    {
      name: 'admin-auth-storage',
    }
  )
);
