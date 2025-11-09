import { create } from 'zustand';

interface Question {
  questionId: string;
  text: string;
  options: Array<{ id: string; text: string; order: number }>;
  timeWindow: number;
  startTime: number;
}

interface LeaderboardEntry {
  playerId: string;
  username: string;
  score: number;
  rank: number;
}

interface GameStore {
  gameId: string | null;
  gameStatus: 'waiting' | 'active' | 'paused' | 'ended';
  currentQuestion: Question | null;
  playerCount: number;
  score: number;
  rank: number;
  leaderboard: LeaderboardEntry[];
  selectedAnswerId: string | null;
  answerSubmitted: boolean;
  lastAnswerCorrect: boolean | null;
  lastPointsEarned: number;
  
  setGameId: (gameId: string) => void;
  setGameStatus: (status: 'waiting' | 'active' | 'paused' | 'ended') => void;
  setCurrentQuestion: (question: Question | null) => void;
  setPlayerCount: (count: number) => void;
  setScore: (score: number) => void;
  setRank: (rank: number) => void;
  setLeaderboard: (leaderboard: LeaderboardEntry[]) => void;
  setSelectedAnswer: (answerId: string) => void;
  setAnswerSubmitted: (submitted: boolean) => void;
  setAnswerFeedback: (correct: boolean, points: number) => void;
  resetGame: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  gameId: null,
  gameStatus: 'waiting',
  currentQuestion: null,
  playerCount: 0,
  score: 0,
  rank: 0,
  leaderboard: [],
  selectedAnswerId: null,
  answerSubmitted: false,
  lastAnswerCorrect: null,
  lastPointsEarned: 0,
  
  setGameId: (gameId) => set({ gameId }),
  setGameStatus: (status) => set({ gameStatus: status }),
  setCurrentQuestion: (question) => set({ 
    currentQuestion: question,
    selectedAnswerId: null,
    answerSubmitted: false,
  }),
  setPlayerCount: (count) => set({ playerCount: count }),
  setScore: (score) => set({ score }),
  setRank: (rank) => set({ rank }),
  setLeaderboard: (leaderboard) => set({ leaderboard }),
  setSelectedAnswer: (answerId) => set({ selectedAnswerId: answerId }),
  setAnswerSubmitted: (submitted) => set({ answerSubmitted: submitted }),
  setAnswerFeedback: (correct, points) => set({ 
    lastAnswerCorrect: correct,
    lastPointsEarned: points,
  }),
  resetGame: () => set({
    gameId: null,
    gameStatus: 'waiting',
    currentQuestion: null,
    playerCount: 0,
    score: 0,
    rank: 0,
    leaderboard: [],
    selectedAnswerId: null,
    answerSubmitted: false,
    lastAnswerCorrect: null,
    lastPointsEarned: 0,
  }),
}));
