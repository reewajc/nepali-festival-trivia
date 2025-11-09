import { APIGatewayProxyHandler } from 'aws-lambda';
import { QuestionRoundService } from '../../services/question-round.service';
import { successResponse, errorResponse } from '../../shared/response';
import { verifyAdminToken } from '../../middleware/auth.middleware';

/**
 * Start a question round
 * POST /games/:id/questions/:questionId/start
 */
export const startQuestionRoundHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const admin = await verifyAdminToken(event);
    if (!admin) {
      return errorResponse('Unauthorized', 401);
    }

    const gameId = event.pathParameters?.id;
    const questionId = event.pathParameters?.questionId;

    if (!gameId || !questionId) {
      return errorResponse('Game ID and Question ID are required', 400);
    }

    await QuestionRoundService.startQuestionRound(gameId, questionId);
    return successResponse({ message: 'Question round started', gameId, questionId });
  } catch (error: any) {
    console.error('Error starting question round:', error);
    return errorResponse(error.message || 'Failed to start question round', 500);
  }
};

/**
 * End a question round
 * POST /games/:id/questions/end
 */
export const endQuestionRoundHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const admin = await verifyAdminToken(event);
    if (!admin) {
      return errorResponse('Unauthorized', 401);
    }

    const gameId = event.pathParameters?.id;
    if (!gameId) {
      return errorResponse('Game ID is required', 400);
    }

    const stats = await QuestionRoundService.endQuestionRound(gameId);
    return successResponse({ message: 'Question round ended', stats });
  } catch (error: any) {
    console.error('Error ending question round:', error);
    return errorResponse(error.message || 'Failed to end question round', 500);
  }
};

/**
 * Get current question for a game
 * GET /games/:id/questions/current
 */
export const getCurrentQuestionHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const gameId = event.pathParameters?.id;
    if (!gameId) {
      return errorResponse('Game ID is required', 400);
    }

    const question = await QuestionRoundService.getCurrentQuestion(gameId);
    if (!question) {
      return errorResponse('No active question', 404);
    }

    return successResponse(question);
  } catch (error: any) {
    console.error('Error getting current question:', error);
    return errorResponse(error.message || 'Failed to get current question', 500);
  }
};
