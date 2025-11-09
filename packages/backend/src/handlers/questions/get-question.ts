// Get question handler

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { QuestionService } from '../../services/question.service';
import { verifyAdminToken } from '../../middleware/auth.middleware';
import {
  withErrorHandling,
  withCORS,
  withLogging,
  compose,
  successResponse,
  notFoundResponse,
} from '../../shared';

const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  // Verify admin authentication
  await verifyAdminToken(event);

  const questionId = event.pathParameters?.id;
  if (!questionId) {
    return notFoundResponse('Question ID is required');
  }

  // Get question
  const question = await QuestionService.getQuestion(questionId);

  return successResponse({
    questionId: question.questionId,
    text: question.text,
    options: question.options,
    correctAnswerId: question.correctAnswerId,
    timeWindow: question.timeWindow,
    category: question.category,
    difficulty: question.difficulty,
    createdAt: question.createdAt,
    updatedAt: question.updatedAt,
  });
};

// Apply middleware
export const getQuestionHandler = compose(
  withErrorHandling,
  withCORS,
  withLogging
)(handler);
