import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  UpdateCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import { GameService } from './game.service';
import { QuestionRoundService } from './question-round.service';
import { WebSocketService } from './websocket.service';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const GAMES_TABLE_NAME = process.env.GAMES_TABLE_NAME!;
const ANSWERS_TABLE_NAME = process.env.ANSWERS_TABLE_NAME!;

export interface Answer {
  gameId: string;
  questionId: string;
  playerId: string;
  selectedAnswerId: string;
  isCorrect: boolean;
  responseTime: number;
  pointsEarned: number;
  submittedAt: number;
}

export interface AnswerResult {
  isCorrect: boolean;
  pointsEarned: number;
  responseTime: number;
}

/**
 * Answer Submission and Scoring Service
 */
export class AnswerService {
  /**
   * Calculate points based on correctness and response time
   * Base points: 1000 for correct answer
   * Speed bonus: Up to 500 points (linear decay based on response time)
   */
  static calculatePoints(isCorrect: boolean, responseTime: number, timeWindow: number): number {
    if (!isCorrect) {
      return 0;
    }

    const basePoints = 1000;
    const timeWindowMs = timeWindow * 1000;
    const speedBonus = Math.floor((1 - responseTime / timeWindowMs) * 500);

    return basePoints + Math.max(0, speedBonus);
  }

  /**
   * Submit an answer for a question
   */
  static async submitAnswer(
    gameId: string,
    playerId: string,
    questionId: string,
    answerId: string,
    timestamp: number
  ): Promise<AnswerResult> {
    try {
      // Get game and verify it's active
      const game = await GameService.getGame(gameId);
      if (!game) {
        throw new Error('Game not found');
      }

      if (game.status !== 'active') {
        throw new Error(`Cannot submit answer when game is ${game.status}`);
      }

      // Verify this is the current question
      if (!game.currentQuestionStartTime) {
        throw new Error('No active question round');
      }

      const currentQuestionId = game.questionIds[game.currentQuestionIndex];
      if (currentQuestionId !== questionId) {
        throw new Error('Question is not currently active');
      }

      // Get question details
      const question = await QuestionRoundService.getQuestion(questionId);
      if (!question) {
        throw new Error('Question not found');
      }

      // Calculate response time
      const responseTime = timestamp - game.currentQuestionStartTime;
      const timeWindowMs = question.timeWindow * 1000;

      // Validate timestamp (must be within time window)
      if (responseTime < 0) {
        throw new Error('Invalid timestamp: answer submitted before question started');
      }

      if (responseTime > timeWindowMs) {
        throw new Error('Time window expired');
      }

      // Check if player already answered this question
      const existingAnswer = await this.getAnswer(gameId, questionId, playerId);
      if (existingAnswer) {
        throw new Error('Answer already submitted for this question');
      }

      // Check if answer is correct
      const isCorrect = answerId === question.correctAnswerId;

      // Calculate points
      const pointsEarned = this.calculatePoints(isCorrect, responseTime, question.timeWindow);

      const now = Date.now();

      // Store answer
      const answer: Answer = {
        gameId,
        questionId,
        playerId,
        selectedAnswerId: answerId,
        isCorrect,
        responseTime,
        pointsEarned,
        submittedAt: now,
      };

      await docClient.send(
        new PutCommand({
          TableName: ANSWERS_TABLE_NAME,
          Item: {
            PK: `GAME#${gameId}#QUESTION#${questionId}`,
            SK: `PLAYER#${playerId}`,
            ...answer,
          },
          ConditionExpression: 'attribute_not_exists(PK)',
        })
      );

      // Update player score in game
      await this.updatePlayerScore(gameId, playerId, pointsEarned, responseTime);

      // Send immediate feedback to player
      await WebSocketService.sendToPlayer(playerId, {
        type: 'answer_received',
        isCorrect,
        pointsEarned,
        responseTime,
      });

      console.log(
        `Answer submitted: game=${gameId}, player=${playerId}, question=${questionId}, correct=${isCorrect}, points=${pointsEarned}`
      );

      return {
        isCorrect,
        pointsEarned,
        responseTime,
      };
    } catch (error: any) {
      if (error.name === 'ConditionalCheckFailedException') {
        throw new Error('Answer already submitted for this question');
      }
      console.error('Error submitting answer:', error);
      throw error;
    }
  }

  /**
   * Update player's score and total response time
   */
  static async updatePlayerScore(
    gameId: string,
    playerId: string,
    pointsEarned: number,
    responseTime: number
  ): Promise<void> {
    try {
      const now = Date.now();

      await docClient.send(
        new UpdateCommand({
          TableName: GAMES_TABLE_NAME,
          Key: {
            PK: `GAME#${gameId}`,
            SK: `PLAYER#${playerId}`,
          },
          UpdateExpression:
            'SET score = if_not_exists(score, :zero) + :points, ' +
            'totalResponseTime = if_not_exists(totalResponseTime, :zero) + :time, ' +
            'lastAnswerAt = :now',
          ExpressionAttributeValues: {
            ':zero': 0,
            ':points': pointsEarned,
            ':time': responseTime,
            ':now': now,
          },
        })
      );

      console.log(`Player ${playerId} score updated: +${pointsEarned} points`);
    } catch (error) {
      console.error('Error updating player score:', error);
      throw error;
    }
  }

  /**
   * Get an answer for a specific player and question
   */
  static async getAnswer(
    gameId: string,
    questionId: string,
    playerId: string
  ): Promise<Answer | null> {
    try {
      const result = await docClient.send(
        new GetCommand({
          TableName: ANSWERS_TABLE_NAME,
          Key: {
            PK: `GAME#${gameId}#QUESTION#${questionId}`,
            SK: `PLAYER#${playerId}`,
          },
        })
      );

      return result.Item ? (result.Item as Answer) : null;
    } catch (error) {
      console.error('Error getting answer:', error);
      throw error;
    }
  }

  /**
   * Get all answers for a player in a game
   */
  static async getPlayerAnswers(gameId: string, playerId: string): Promise<Answer[]> {
    try {
      const result = await docClient.send(
        new QueryCommand({
          TableName: ANSWERS_TABLE_NAME,
          KeyConditionExpression: 'begins_with(PK, :pk) AND SK = :sk',
          ExpressionAttributeValues: {
            ':pk': `GAME#${gameId}#QUESTION#`,
            ':sk': `PLAYER#${playerId}`,
          },
        })
      );

      return (result.Items || []) as Answer[];
    } catch (error) {
      console.error('Error getting player answers:', error);
      throw error;
    }
  }

  /**
   * Get answer statistics for a question
   */
  static async getQuestionStats(gameId: string, questionId: string): Promise<any> {
    try {
      const answers = await QuestionRoundService.getQuestionAnswers(gameId, questionId);

      const totalAnswers = answers.length;
      const correctAnswers = answers.filter((a) => a.isCorrect).length;
      const averageResponseTime =
        totalAnswers > 0 ? answers.reduce((sum, a) => sum + a.responseTime, 0) / totalAnswers : 0;

      const answerDistribution: { [key: string]: number } = {};
      answers.forEach((answer) => {
        answerDistribution[answer.selectedAnswerId] =
          (answerDistribution[answer.selectedAnswerId] || 0) + 1;
      });

      return {
        totalAnswers,
        correctAnswers,
        averageResponseTime,
        answerDistribution,
      };
    } catch (error) {
      console.error('Error getting question stats:', error);
      throw error;
    }
  }
}
