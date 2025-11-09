// List questions handler

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { QuestionService } from '../../services/question.service';
import { verifyAdminToken } from '../../middleware/auth.middleware';
import {
  withErrorHandling,
  withCORS,
  withLogging,
  compose,
  successResponse,
} from '../../shared';

const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  // Verify admin authentication
  await verifyAdminToken(event);

  // Parse query parameters for filters
  const category = event.queryStringParameters?.category;
  const difficulty = event.queryStringParameters?.difficulty as 'easy' | 'medium' | 'hard' | undefined;

  // List questions
  const questions = await QuestionService.listQuestions({
    category,
    difficulty,
  });

  return successResponse({
    questions: questions.map(q => ({
      questionId: q.questionId,
      text: q.text,
      options: q.options,
      correctAnswerId: q.correctAnswerId,
      timeWindow: q.timeWindow,
      category: q.category,
      difficulty: q.difficulty,
      createdAt: q.createdAt,
      updatedAt: q.updatedAt,
    })),
    count: questions.length,
  });
};

// Apply middleware
export const listQuestionsHandler = compose(
  withErrorHandling,
  withCORS,
  withLogging
)(handler);
