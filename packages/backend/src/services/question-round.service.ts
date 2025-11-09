import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, UpdateCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { WebSocketService } from './websocket.service';
import { GameService } from './game.service';
import { LeaderboardService } from './leaderboard.service';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const GAMES_TABLE_NAME = process.env.GAMES_TABLE_NAME!;
const QUESTIONS_TABLE_NAME = process.env.QUESTIONS_TABLE_NAME!;
const ANSWERS_TABLE_NAME = process.env.ANSWERS_TABLE_NAME!;

export interface Question {
  questionId: string;
  text: string;
  options: AnswerOption[];
  correctAnswerId: string;
  timeWindow: number;
  category?: string;
  difficulty?: string;
}

export interface AnswerOption {
  id: string;
  text: string;
  order: number;
}

export interface QuestionData {
  questionId: string;
  text: string;
  options: { id: string; text: string; order: number }[];
}

export interface QuestionStats {
  totalAnswers: number;
  correctAnswers: number;
  averageResponseTime: number;
  answerDistribution: { [answerId: string]: number };
}

/**
 * Question Round Management Service
 * Handles question rounds during gameplay
 */
export class QuestionRoundService {
  /**
   * Get a question by ID
   */
  static async getQuestion(questionId: string): Promise<Question | null> {
    try {
      const result = await docClient.send(
        new GetCommand({
          TableName: QUESTIONS_TABLE_NAME,
          Key: {
            PK: `QUESTION#${questionId}`,
            SK: 'METADATA',
          },
        })
      );

      return result.Item ? (result.Item as Question) : null;
    } catch (error) {
      console.error('Error getting question:', error);
      throw error;
    }
  }

  /**
   * Start a question round
   */
  static async startQuestionRound(gameId: string, questionId: string): Promise<void> {
    try {
      const game = await GameService.getGame(gameId);
      if (!game) {
        throw new Error('Game not found');
      }

      if (game.status !== 'active') {
        throw new Error(`Cannot start question round when game is ${game.status}`);
      }

      const question = await this.getQuestion(questionId);
      if (!question) {
        throw new Error('Question not found');
      }

      const now = Date.now();
      const questionIndex = game.questionIds.indexOf(questionId);

      // Update game with current question
      await docClient.send(
        new UpdateCommand({
          TableName: GAMES_TABLE_NAME,
          Key: {
            PK: `GAME#${gameId}`,
            SK: 'METADATA',
          },
          UpdateExpression:
            'SET currentQuestionIndex = :index, currentQuestionStartTime = :startTime',
          ExpressionAttributeValues: {
            ':index': questionIndex,
            ':startTime': now,
          },
        })
      );

      // Prepare question data (without correct answer)
      const questionData: QuestionData = {
        questionId: question.questionId,
        text: question.text,
        options: question.options.map((opt) => ({
          id: opt.id,
          text: opt.text,
          order: opt.order,
        })),
      };

      // Broadcast question to all players
      await WebSocketService.broadcastToGame(gameId, {
        type: 'question_start',
        question: questionData,
        timeWindow: question.timeWindow,
        startTime: now,
      });

      console.log(`Question round started for game ${gameId}, question ${questionId}`);

      // Schedule question end (in a real implementation, use Step Functions or EventBridge)
      // For now, the admin will manually trigger the end or it will be triggered after timeWindow
    } catch (error) {
      console.error('Error starting question round:', error);
      throw error;
    }
  }

  /**
   * End a question round and calculate statistics
   */
  static async endQuestionRound(gameId: string): Promise<QuestionStats> {
    try {
      const game = await GameService.getGame(gameId);
      if (!game) {
        throw new Error('Game not found');
      }

      if (game.currentQuestionIndex === -1) {
        throw new Error('No active question round');
      }

      const questionId = game.questionIds[game.currentQuestionIndex];
      const question = await this.getQuestion(questionId);
      if (!question) {
        throw new Error('Question not found');
      }

      // Get all answers for this question
      const answers = await this.getQuestionAnswers(gameId, questionId);

      // Calculate statistics
      const stats: QuestionStats = {
        totalAnswers: answers.length,
        correctAnswers: answers.filter((a) => a.isCorrect).length,
        averageResponseTime:
          answers.length > 0
            ? answers.reduce((sum, a) => sum + a.responseTime, 0) / answers.length
            : 0,
        answerDistribution: {},
      };

      // Calculate answer distribution
      question.options.forEach((opt) => {
        stats.answerDistribution[opt.id] = 0;
      });
      answers.forEach((answer) => {
        stats.answerDistribution[answer.selectedAnswerId] =
          (stats.answerDistribution[answer.selectedAnswerId] || 0) + 1;
      });

      // Clear current question
      await docClient.send(
        new UpdateCommand({
          TableName: GAMES_TABLE_NAME,
          Key: {
            PK: `GAME#${gameId}`,
            SK: 'METADATA',
          },
          UpdateExpression: 'REMOVE currentQuestionStartTime',
        })
      );

      // Broadcast results to all players
      await WebSocketService.broadcastToGame(gameId, {
        type: 'question_end',
        correctAnswerId: question.correctAnswerId,
        stats,
      });

      // Broadcast updated leaderboard after question ends
      await LeaderboardService.broadcastLeaderboardUpdate(gameId);

      console.log(
        `Question round ended for game ${gameId}, question ${questionId}: ${stats.correctAnswers}/${stats.totalAnswers} correct`
      );

      return stats;
    } catch (error) {
      console.error('Error ending question round:', error);
      throw error;
    }
  }

  /**
   * Get all answers for a specific question in a game
   */
  static async getQuestionAnswers(gameId: string, questionId: string): Promise<any[]> {
    try {
      const result = await docClient.send(
        new QueryCommand({
          TableName: ANSWERS_TABLE_NAME,
          KeyConditionExpression: 'PK = :pk',
          ExpressionAttributeValues: {
            ':pk': `GAME#${gameId}#QUESTION#${questionId}`,
          },
        })
      );

      return result.Items || [];
    } catch (error) {
      console.error('Error getting question answers:', error);
      throw error;
    }
  }

  /**
   * Get current question for a game
   */
  static async getCurrentQuestion(gameId: string): Promise<Question | null> {
    try {
      const game = await GameService.getGame(gameId);
      if (!game || game.currentQuestionIndex === -1) {
        return null;
      }

      const questionId = game.questionIds[game.currentQuestionIndex];
      return await this.getQuestion(questionId);
    } catch (error) {
      console.error('Error getting current question:', error);
      throw error;
    }
  }

  /**
   * Check if a question round is active
   */
  static async isQuestionRoundActive(gameId: string): Promise<boolean> {
    try {
      const game = await GameService.getGame(gameId);
      return !!(game && game.currentQuestionStartTime);
    } catch (error) {
      console.error('Error checking question round status:', error);
      return false;
    }
  }

  /**
   * Get remaining time for current question
   */
  static async getRemainingTime(gameId: string): Promise<number> {
    try {
      const game = await GameService.getGame(gameId);
      if (!game || !game.currentQuestionStartTime) {
        return 0;
      }

      const question = await this.getCurrentQuestion(gameId);
      if (!question) {
        return 0;
      }

      const elapsed = Date.now() - game.currentQuestionStartTime;
      const remaining = question.timeWindow * 1000 - elapsed;

      return Math.max(0, remaining);
    } catch (error) {
      console.error('Error getting remaining time:', error);
      return 0;
    }
  }
}
