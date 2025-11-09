// Delete question handler

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { QuestionService } from '../../services/question.service';
import { verifyAdminToken } from '../../middleware/auth.middleware';
import {
  withErrorHandling,
  withCORS,
  withLogging,
  compose,
  noContentResponse,
  notFoundResponse,
} from '../../shared';

const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  // Verify admin authentication
  await verifyAdminToken(event);

  const questionId = event.pathParameters?.id;
  if (!questionId) {
    return notFoundResponse('Question ID is required');
  }

  // Delete question
  await QuestionService.deleteQuestion(questionId);

  return noContentResponse();
};

// Apply middleware
export const deleteQuestionHandler = compose(
  withErrorHandling,
  withCORS,
  withLogging
)(handler);
