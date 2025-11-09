// Update question handler

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { QuestionService } from '../../services/question.service';
import { verifyAdminToken } from '../../middleware/auth.middleware';
import {
  withErrorHandling,
  withCORS,
  withLogging,
  compose,
  parseBody,
  successResponse,
  notFoundResponse,
} from '../../shared';

interface UpdateQuestionRequest {
  text?: string;
  options?: { text: string; order: number }[];
  correctAnswerIndex?: number;
  timeWindow?: number;
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  // Verify admin authentication
  const auth = await verifyAdminToken(event);

  const questionId = event.pathParameters?.id;
  if (!questionId) {
    return notFoundResponse('Question ID is required');
  }

  // Parse request body
  const body = parseBody<UpdateQuestionRequest>(event.body);

  // Update question
  const question = await QuestionService.updateQuestion(
    questionId,
    body,
    auth.userId
  );

  return successResponse({
    questionId: question.questionId,
    text: question.text,
    options: question.options,
    correctAnswerId: question.correctAnswerId,
    timeWindow: question.timeWindow,
    category: question.category,
    difficulty: question.difficulty,
    updatedAt: question.updatedAt,
  });
};

// Apply middleware
export const updateQuestionHandler = compose(
  withErrorHandling,
  withCORS,
  withLogging
)(handler);
