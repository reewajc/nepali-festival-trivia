import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Player {
  playerId: string;
  username: string;
  email?: string;
  sessionToken: string;
}

interface PlayerStore {
  player: Player | null;
  setPlayer: (player: Player) => void;
  clearPlayer: () => void;
}

export const usePlayerStore = create<PlayerStore>()(
  persist(
    (set) => ({
      player: null,
      setPlayer: (player) => set({ player }),
      clearPlayer: () => set({ player: null }),
    }),
    {
      name: 'festival-trivia-player',
    }
  )
);
