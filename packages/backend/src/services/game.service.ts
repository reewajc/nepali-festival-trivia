import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  UpdateCommand,
  QueryCommand,
  BatchGetCommand,
} from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';
import { WebSocketService } from './websocket.service';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const GAMES_TABLE_NAME = process.env.GAMES_TABLE_NAME!;
const QUESTIONS_TABLE_NAME = process.env.QUESTIONS_TABLE_NAME!;
const ANSWERS_TABLE_NAME = process.env.ANSWERS_TABLE_NAME!;

export interface Game {
  gameId: string;
  status: 'pending' | 'active' | 'paused' | 'completed';
  createdBy: string;
  questionIds: string[];
  currentQuestionIndex: number;
  currentQuestionStartTime?: number;
  createdAt: number;
  startedAt?: number;
  endedAt?: number;
}

export interface GamePlayer {
  playerId: string;
  username: string;
  score: number;
  totalResponseTime: number;
  joinedAt: number;
  lastAnswerAt?: number;
}

export interface GameResults {
  gameId: string;
  totalQuestions: number;
  totalPlayers: number;
  leaderboard: LeaderboardEntry[];
  completedAt: number;
}

export interface LeaderboardEntry {
  playerId: string;
  username: string;
  score: number;
  rank: number;
  totalResponseTime: number;
}

/**
 * Game Controller Service
 * Manages game lifecycle and state
 */
export class GameService {
  /**
   * Create a new game
   */
  static async createGame(adminId: string, questionIds: string[]): Promise<Game> {
    try {
      const gameId = uuidv4();
      const now = Date.now();

      const game: Game = {
        gameId,
        status: 'pending',
        createdBy: adminId,
        questionIds,
        currentQuestionIndex: -1,
        createdAt: now,
      };

      await docClient.send(
        new PutCommand({
          TableName: GAMES_TABLE_NAME,
          Item: {
            PK: `GAME#${gameId}`,
            SK: 'METADATA',
            ...game,
            GSI1PK: 'GAMES',
            GSI1SK: `${game.status}#${now}`,
          },
        })
      );

      console.log(`Game ${gameId} created with ${questionIds.length} questions`);
      return game;
    } catch (error) {
      console.error('Error creating game:', error);
      throw error;
    }
  }

  /**
   * Get game by ID
   */
  static async getGame(gameId: string): Promise<Game | null> {
    try {
      const result = await docClient.send(
        new GetCommand({
          TableName: GAMES_TABLE_NAME,
          Key: {
            PK: `GAME#${gameId}`,
            SK: 'METADATA',
          },
        })
      );

      return result.Item ? (result.Item as Game) : null;
    } catch (error) {
      console.error('Error getting game:', error);
      throw error;
    }
  }

  /**
   * Start a game
   */
  static async startGame(gameId: string): Promise<void> {
    try {
      const game = await this.getGame(gameId);
      if (!game) {
        throw new Error('Game not found');
      }

      if (game.status !== 'pending') {
        throw new Error(`Cannot start game in ${game.status} status`);
      }

      const now = Date.now();

      await docClient.send(
        new UpdateCommand({
          TableName: GAMES_TABLE_NAME,
          Key: {
            PK: `GAME#${gameId}`,
            SK: 'METADATA',
          },
          UpdateExpression: 'SET #status = :status, startedAt = :now, GSI1SK = :gsi1sk',
          ExpressionAttributeNames: {
            '#status': 'status',
          },
          ExpressionAttributeValues: {
            ':status': 'active',
            ':now': now,
            ':gsi1sk': `active#${now}`,
          },
        })
      );

      // Notify all connected players
      await WebSocketService.broadcastToGame(gameId, {
        type: 'game_started',
        gameId,
        totalQuestions: game.questionIds.length,
      });

      console.log(`Game ${gameId} started`);
    } catch (error) {
      console.error('Error starting game:', error);
      throw error;
    }
  }

  /**
   * Pause a game
   */
  static async pauseGame(gameId: string): Promise<void> {
    try {
      const game = await this.getGame(gameId);
      if (!game) {
        throw new Error('Game not found');
      }

      if (game.status !== 'active') {
        throw new Error(`Cannot pause game in ${game.status} status`);
      }

      const now = Date.now();

      await docClient.send(
        new UpdateCommand({
          TableName: GAMES_TABLE_NAME,
          Key: {
            PK: `GAME#${gameId}`,
            SK: 'METADATA',
          },
          UpdateExpression: 'SET #status = :status, GSI1SK = :gsi1sk',
          ExpressionAttributeNames: {
            '#status': 'status',
          },
          ExpressionAttributeValues: {
            ':status': 'paused',
            ':gsi1sk': `paused#${now}`,
          },
        })
      );

      // Notify all connected players
      await WebSocketService.broadcastToGame(gameId, {
        type: 'game_paused',
      });

      console.log(`Game ${gameId} paused`);
    } catch (error) {
      console.error('Error pausing game:', error);
      throw error;
    }
  }

  /**
   * Resume a paused game
   */
  static async resumeGame(gameId: string): Promise<void> {
    try {
      const game = await this.getGame(gameId);
      if (!game) {
        throw new Error('Game not found');
      }

      if (game.status !== 'paused') {
        throw new Error(`Cannot resume game in ${game.status} status`);
      }

      const now = Date.now();

      await docClient.send(
        new UpdateCommand({
          TableName: GAMES_TABLE_NAME,
          Key: {
            PK: `GAME#${gameId}`,
            SK: 'METADATA',
          },
          UpdateExpression: 'SET #status = :status, GSI1SK = :gsi1sk',
          ExpressionAttributeNames: {
            '#status': 'status',
          },
          ExpressionAttributeValues: {
            ':status': 'active',
            ':gsi1sk': `active#${now}`,
          },
        })
      );

      // Notify all connected players
      await WebSocketService.broadcastToGame(gameId, {
        type: 'game_resumed',
      });

      console.log(`Game ${gameId} resumed`);
    } catch (error) {
      console.error('Error resuming game:', error);
      throw error;
    }
  }

  /**
   * End a game and calculate final results
   */
  static async endGame(gameId: string): Promise<GameResults> {
    try {
      const game = await this.getGame(gameId);
      if (!game) {
        throw new Error('Game not found');
      }

      if (game.status === 'completed') {
        throw new Error('Game already completed');
      }

      const now = Date.now();

      await docClient.send(
        new UpdateCommand({
          TableName: GAMES_TABLE_NAME,
          Key: {
            PK: `GAME#${gameId}`,
            SK: 'METADATA',
          },
          UpdateExpression: 'SET #status = :status, endedAt = :now, GSI1SK = :gsi1sk',
          ExpressionAttributeNames: {
            '#status': 'status',
          },
          ExpressionAttributeValues: {
            ':status': 'completed',
            ':now': now,
            ':gsi1sk': `completed#${now}`,
          },
        })
      );

      // Calculate final results
      const leaderboard = await this.getLeaderboard(gameId, 100); // Get all players
      const playerCount = await WebSocketService.getGamePlayerCount(gameId);

      const results: GameResults = {
        gameId,
        totalQuestions: game.questionIds.length,
        totalPlayers: playerCount,
        leaderboard,
        completedAt: now,
      };

      // Notify all connected players
      await WebSocketService.broadcastToGame(gameId, {
        type: 'game_ended',
        finalResults: results,
      });

      console.log(`Game ${gameId} ended with ${playerCount} players`);
      return results;
    } catch (error) {
      console.error('Error ending game:', error);
      throw error;
    }
  }

  /**
   * Get all players in a game
   */
  static async getGamePlayers(gameId: string): Promise<GamePlayer[]> {
    try {
      const result = await docClient.send(
        new QueryCommand({
          TableName: GAMES_TABLE_NAME,
          KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
          ExpressionAttributeValues: {
            ':pk': `GAME#${gameId}`,
            ':sk': 'PLAYER#',
          },
        })
      );

      return (result.Items || []) as GamePlayer[];
    } catch (error) {
      console.error('Error getting game players:', error);
      throw error;
    }
  }

  /**
   * Get leaderboard for a game
   */
  static async getLeaderboard(gameId: string, limit: number = 10): Promise<LeaderboardEntry[]> {
    try {
      const players = await this.getGamePlayers(gameId);

      // Sort by score (descending), then by totalResponseTime (ascending)
      const sorted = players.sort((a, b) => {
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        return a.totalResponseTime - b.totalResponseTime;
      });

      // Add ranks and limit results
      const leaderboard: LeaderboardEntry[] = sorted.slice(0, limit).map((player, index) => ({
        playerId: player.playerId,
        username: player.username,
        score: player.score,
        rank: index + 1,
        totalResponseTime: player.totalResponseTime,
      }));

      return leaderboard;
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      throw error;
    }
  }

  /**
   * Get player rank in a game
   */
  static async getPlayerRank(gameId: string, playerId: string): Promise<number> {
    try {
      const players = await this.getGamePlayers(gameId);

      // Sort by score (descending), then by totalResponseTime (ascending)
      const sorted = players.sort((a, b) => {
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        return a.totalResponseTime - b.totalResponseTime;
      });

      const rank = sorted.findIndex((p) => p.playerId === playerId);
      return rank === -1 ? -1 : rank + 1;
    } catch (error) {
      console.error('Error getting player rank:', error);
      throw error;
    }
  }

  /**
   * Add a player to a game
   */
  static async addPlayerToGame(
    gameId: string,
    playerId: string,
    username: string
  ): Promise<void> {
    try {
      const now = Date.now();

      await docClient.send(
        new PutCommand({
          TableName: GAMES_TABLE_NAME,
          Item: {
            PK: `GAME#${gameId}`,
            SK: `PLAYER#${playerId}`,
            playerId,
            username,
            score: 0,
            totalResponseTime: 0,
            joinedAt: now,
          },
          ConditionExpression: 'attribute_not_exists(PK)',
        })
      );

      console.log(`Player ${playerId} added to game ${gameId}`);
    } catch (error: any) {
      if (error.name === 'ConditionalCheckFailedException') {
        console.log(`Player ${playerId} already in game ${gameId}`);
        return;
      }
      throw error;
    }
  }
}
