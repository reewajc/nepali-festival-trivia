// Create question handler

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { QuestionService } from '../../services/question.service';
import { verifyAdminToken } from '../../middleware/auth.middleware';
import {
  withErrorHandling,
  withCORS,
  withLogging,
  compose,
  parseBody,
  validateRequiredFields,
  createdResponse,
} from '../../shared';

interface CreateQuestionRequest {
  text: string;
  options: { text: string; order: number }[];
  correctAnswerIndex: number;
  timeWindow: number;
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  // Verify admin authentication
  const auth = await verifyAdminToken(event);

  // Parse and validate request body
  const body = parseBody<CreateQuestionRequest>(event.body);
  validateRequiredFields(body, ['text', 'options', 'correctAnswerIndex', 'timeWindow']);

  // Create question
  const question = await QuestionService.createQuestion(
    {
      text: body.text,
      options: body.options,
      correctAnswerIndex: body.correctAnswerIndex,
      timeWindow: body.timeWindow,
      category: body.category,
      difficulty: body.difficulty,
    },
    auth.userId
  );

  return createdResponse({
    questionId: question.questionId,
    text: question.text,
    options: question.options,
    correctAnswerId: question.correctAnswerId,
    timeWindow: question.timeWindow,
    category: question.category,
    difficulty: question.difficulty,
    createdAt: question.createdAt,
  });
};

// Apply middleware
export const createQuestionHandler = compose(
  withErrorHandling,
  withCORS,
  withLogging
)(handler);
