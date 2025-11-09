// Shared TypeScript types for the backend

export interface User {
  PK: string;
  SK: string;
  userId: string;
  username: string;
  email?: string;
  role: 'player' | 'admin';
  createdAt: number;
  lastActive: number;
  GSI1PK: string;
  GSI1SK: string;
}

export interface AdminUser extends User {
  passwordHash: string;
  salt: string;
}

export interface Game {
  PK: string;
  SK: string;
  gameId: string;
  status: 'pending' | 'active' | 'paused' | 'completed';
  createdBy: string;
  questionIds: string[];
  currentQuestionIndex: number;
  currentQuestionStartTime?: number;
  createdAt: number;
  startedAt?: number;
  endedAt?: number;
  GSI1PK: string;
  GSI1SK: string;
}

export interface Question {
  PK: string;
  SK: string;
  questionId: string;
  text: string;
  options: AnswerOption[];
  correctAnswerId: string;
  timeWindow: number;
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface AnswerOption {
  id: string;
  text: string;
  order: number;
}

export interface Answer {
  PK: string;
  SK: string;
  gameId: string;
  questionId: string;
  playerId: string;
  selectedAnswerId: string;
  isCorrect: boolean;
  responseTime: number;
  pointsEarned: number;
  submittedAt: number;
}

export interface Connection {
  PK: string;
  SK: string;
  connectionId: string;
  playerId: string;
  gameId?: string;
  connectedAt: number;
  lastPingAt: number;
  GSI1PK: string;
  GSI1SK: string;
  ttl: number;
}
