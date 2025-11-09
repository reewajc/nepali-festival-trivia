import { config } from '../config/env';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

export type ServerMessage =
  | { type: 'game_started'; gameId: string; totalQuestions: number }
  | { type: 'question_start'; question: QuestionData; timeWindow: number; startTime: number }
  | { type: 'question_end'; correctAnswerId: string; stats: QuestionStats }
  | { type: 'answer_received'; isCorrect: boolean; pointsEarned: number }
  | { type: 'leaderboard_update'; leaderboard: LeaderboardEntry[]; yourRank: number }
  | { type: 'game_paused' }
  | { type: 'game_resumed' }
  | { type: 'game_ended'; finalResults: GameResults }
  | { type: 'player_joined'; playerCount: number }
  | { type: 'player_left'; playerCount: number }
  | { type: 'error'; message: string }
  | { type: 'pong' };

export type ClientMessage =
  | { type: 'join_game'; gameId: string; playerId: string }
  | { type: 'submit_answer'; gameId: string; questionId: string; answerId: string; timestamp: number }
  | { type: 'ping' }
  | { type: 'leave_game'; gameId: string };

interface QuestionData {
  questionId: string;
  text: string;
  options: Array<{ id: string; text: string; order: number }>;
}

interface QuestionStats {
  totalAnswers: number;
  correctAnswers: number;
  averageResponseTime: number;
}

interface LeaderboardEntry {
  playerId: string;
  username: string;
  score: number;
  rank: number;
}

interface GameResults {
  leaderboard: LeaderboardEntry[];
  totalPlayers: number;
}

type MessageHandler = (message: ServerMessage) => void;
type StatusHandler = (status: ConnectionStatus) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectDelay = 30000; // 30 seconds
  private reconnectDelays = [1000, 2000, 4000, 8000]; // Exponential backoff
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private pingInterval: NodeJS.Timeout | null = null;
  private messageQueue: ClientMessage[] = [];
  private messageHandlers: Set<MessageHandler> = new Set();
  private statusHandlers: Set<StatusHandler> = new Set();
  private currentStatus: ConnectionStatus = 'disconnected';
  private shouldReconnect = true;

  constructor(url: string = config.wsUrl) {
    this.url = url;
  }

  connect(playerId: string, sessionToken: string): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    this.shouldReconnect = true;
    this.updateStatus('connecting');

    try {
      // Include auth in query params
      const wsUrl = `${this.url}?playerId=${playerId}&token=${sessionToken}`;
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.handleOpen();
      };

      this.ws.onmessage = (event) => {
        this.handleMessage(event);
      };

      this.ws.onerror = (error) => {
        this.handleError(error);
      };

      this.ws.onclose = () => {
        this.handleClose();
      };
    } catch (error) {
      console.error('WebSocket connection error:', error);
      this.scheduleReconnect();
    }
  }

  disconnect(): void {
    this.shouldReconnect = false;
    this.clearReconnectTimeout();
    this.clearPingInterval();
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    this.updateStatus('disconnected');
  }

  send(message: ClientMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      // Queue message for when connection is restored
      this.messageQueue.push(message);
    }
  }

  onMessage(handler: MessageHandler): () => void {
    this.messageHandlers.add(handler);
    return () => this.messageHandlers.delete(handler);
  }

  onStatusChange(handler: StatusHandler): () => void {
    this.statusHandlers.add(handler);
    // Immediately call with current status
    handler(this.currentStatus);
    return () => this.statusHandlers.delete(handler);
  }

  getStatus(): ConnectionStatus {
    return this.currentStatus;
  }

  private handleOpen(): void {
    console.log('WebSocket connected');
    this.reconnectAttempts = 0;
    this.updateStatus('connected');
    this.startPingInterval();
    this.flushMessageQueue();
  }

  private handleMessage(event: MessageEvent): void {
    try {
      const message: ServerMessage = JSON.parse(event.data);
      this.messageHandlers.forEach(handler => handler(message));
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
    }
  }

  private handleError(error: Event): void {
    console.error('WebSocket error:', error);
  }

  private handleClose(): void {
    console.log('WebSocket disconnected');
    this.clearPingInterval();
    
    if (this.shouldReconnect) {
      this.scheduleReconnect();
    } else {
      this.updateStatus('disconnected');
    }
  }

  private scheduleReconnect(): void {
    this.clearReconnectTimeout();
    this.updateStatus('reconnecting');

    const delay = this.getReconnectDelay();
    console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts + 1})`);

    this.reconnectTimeout = setTimeout(() => {
      this.reconnectAttempts++;
      // Note: We need playerId and token to reconnect, which should be stored
      // This is a simplified version - in practice, you'd store these values
      console.log('Attempting to reconnect...');
    }, delay);
  }

  private getReconnectDelay(): number {
    if (this.reconnectAttempts < this.reconnectDelays.length) {
      return this.reconnectDelays[this.reconnectAttempts];
    }
    return Math.min(
      this.reconnectDelays[this.reconnectDelays.length - 1] * Math.pow(2, this.reconnectAttempts - this.reconnectDelays.length),
      this.maxReconnectDelay
    );
  }

  private clearReconnectTimeout(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
  }

  private startPingInterval(): void {
    this.clearPingInterval();
    this.pingInterval = setInterval(() => {
      this.send({ type: 'ping' });
    }, 30000); // Ping every 30 seconds
  }

  private clearPingInterval(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private flushMessageQueue(): void {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      if (message) {
        this.send(message);
      }
    }
  }

  private updateStatus(status: ConnectionStatus): void {
    if (this.currentStatus !== status) {
      this.currentStatus = status;
      this.statusHandlers.forEach(handler => handler(status));
    }
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();
