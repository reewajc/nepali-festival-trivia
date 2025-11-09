// Question management service

import { v4 as uuidv4 } from 'uuid';
import { DynamoDBService, TABLES } from '../shared/dynamodb';
import { Question, AnswerOption, Game } from '../shared/types';
import { ValidationError, NotFoundError, ConflictError } from '../shared/errors';
import { isValidTimeWindow, hasValidOptionCount } from '../shared/validation';

export interface CreateQuestionInput {
  text: string;
  options: { text: string; order: number }[];
  correctAnswerIndex: number;
  timeWindow: number;
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface UpdateQuestionInput {
  text?: string;
  options?: { text: string; order: number }[];
  correctAnswerIndex?: number;
  timeWindow?: number;
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface QuestionFilters {
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export class QuestionService {
  /**
   * Create a new question
   */
  static async createQuestion(
    input: CreateQuestionInput,
    adminId: string
  ): Promise<Question> {
    // Validate time window
    if (!isValidTimeWindow(input.timeWindow)) {
      throw new ValidationError('Time window must be between 5 and 60 seconds');
    }

    // Validate options count
    if (!hasValidOptionCount(input.options)) {
      throw new ValidationError('Question must have exactly 4 options');
    }

    // Validate correct answer index
    if (input.correctAnswerIndex < 0 || input.correctAnswerIndex > 3) {
      throw new ValidationError('Correct answer index must be between 0 and 3');
    }

    // Validate all options have unique order values 0-3
    const orders = input.options.map(opt => opt.order).sort();
    if (orders.join(',') !== '0,1,2,3') {
      throw new ValidationError('Options must have order values 0, 1, 2, and 3');
    }

    // Create question
    const questionId = uuidv4();
    const now = Date.now();

    // Create answer options with IDs
    const options: AnswerOption[] = input.options.map((opt) => ({
      id: uuidv4(),
      text: opt.text,
      order: opt.order,
    }));

    const correctAnswerId = options[input.correctAnswerIndex].id;

    const question: Question = {
      PK: `QUESTION#${questionId}`,
      SK: 'METADATA',
      questionId,
      text: input.text,
      options,
      correctAnswerId,
      timeWindow: input.timeWindow,
      category: input.category,
      difficulty: input.difficulty,
      createdBy: adminId,
      createdAt: now,
      updatedAt: now,
    };

    await DynamoDBService.put(TABLES.QUESTIONS, question);

    return question;
  }

  /**
   * Update an existing question
   */
  static async updateQuestion(
    questionId: string,
    input: UpdateQuestionInput,
    adminId: string
  ): Promise<Question> {
    // Get existing question
    const existing = await this.getQuestion(questionId);

    // Check if question is in an active game
    const isInActiveGame = await this.isQuestionInActiveGame(questionId);
    if (isInActiveGame) {
      throw new ConflictError('Cannot update question that is part of an active game');
    }

    // Validate updates
    if (input.timeWindow !== undefined && !isValidTimeWindow(input.timeWindow)) {
      throw new ValidationError('Time window must be between 5 and 60 seconds');
    }

    if (input.options !== undefined) {
      if (!hasValidOptionCount(input.options)) {
        throw new ValidationError('Question must have exactly 4 options');
      }

      const orders = input.options.map(opt => opt.order).sort();
      if (orders.join(',') !== '0,1,2,3') {
        throw new ValidationError('Options must have order values 0, 1, 2, and 3');
      }
    }

    if (input.correctAnswerIndex !== undefined) {
      if (input.correctAnswerIndex < 0 || input.correctAnswerIndex > 3) {
        throw new ValidationError('Correct answer index must be between 0 and 3');
      }
    }

    // Build updates object
    const updates: Partial<Question> = {
      updatedAt: Date.now(),
    };

    if (input.text !== undefined) {
      updates.text = input.text;
    }

    if (input.timeWindow !== undefined) {
      updates.timeWindow = input.timeWindow;
    }

    if (input.category !== undefined) {
      updates.category = input.category;
    }

    if (input.difficulty !== undefined) {
      updates.difficulty = input.difficulty;
    }

    // Handle options and correct answer together
    if (input.options !== undefined || input.correctAnswerIndex !== undefined) {
      const newOptions = input.options
        ? input.options.map((opt) => ({
            id: uuidv4(),
            text: opt.text,
            order: opt.order,
          }))
        : existing.options;

      const correctIndex = input.correctAnswerIndex ?? 
        existing.options.findIndex(opt => opt.id === existing.correctAnswerId);

      updates.options = newOptions;
      updates.correctAnswerId = newOptions[correctIndex].id;
    }

    // Update in DynamoDB
    const updated = await DynamoDBService.update<Question>(
      TABLES.QUESTIONS,
      { PK: existing.PK, SK: existing.SK },
      updates
    );

    return updated;
  }

  /**
   * Delete a question
   */
  static async deleteQuestion(questionId: string): Promise<void> {
    // Check if question exists
    const question = await this.getQuestion(questionId);

    // Check if question is in an active game
    const isInActiveGame = await this.isQuestionInActiveGame(questionId);
    if (isInActiveGame) {
      throw new ConflictError('Cannot delete question that is part of an active game');
    }

    // Delete from DynamoDB
    await DynamoDBService.delete(TABLES.QUESTIONS, {
      PK: question.PK,
      SK: question.SK,
    });
  }

  /**
   * Get a question by ID
   */
  static async getQuestion(questionId: string): Promise<Question> {
    const question = await DynamoDBService.get<Question>(
      TABLES.QUESTIONS,
      { PK: `QUESTION#${questionId}`, SK: 'METADATA' }
    );

    if (!question) {
      throw new NotFoundError('Question not found');
    }

    return question;
  }

  /**
   * List all questions with optional filters
   */
  static async listQuestions(filters?: QuestionFilters): Promise<Question[]> {
    let questions: Question[];

    if (filters?.category || filters?.difficulty) {
      // Use scan with filter for category/difficulty
      const filterExpressions: string[] = [];
      const expressionValues: Record<string, any> = {};

      if (filters.category) {
        filterExpressions.push('category = :category');
        expressionValues[':category'] = filters.category;
      }

      if (filters.difficulty) {
        filterExpressions.push('difficulty = :difficulty');
        expressionValues[':difficulty'] = filters.difficulty;
      }

      questions = await DynamoDBService.scan<Question>(
        TABLES.QUESTIONS,
        filterExpressions.join(' AND '),
        expressionValues
      );
    } else {
      // Get all questions
      questions = await DynamoDBService.scan<Question>(TABLES.QUESTIONS);
    }

    // Filter to only METADATA items (in case there are other SK values)
    return questions.filter(q => q.SK === 'METADATA');
  }

  /**
   * Check if a question is part of an active game
   */
  static async isQuestionInActiveGame(questionId: string): Promise<boolean> {
    // Query for active games
    const activeGames = await DynamoDBService.query<Game>(
      TABLES.GAMES,
      'GSI1PK = :gsi1pk AND begins_with(GSI1SK, :status)',
      {
        ':gsi1pk': 'GAMES',
        ':status': 'active#',
      },
      undefined,
      'GSI1'
    );

    // Check if any active game contains this question
    return activeGames.some(game => game.questionIds.includes(questionId));
  }
}
