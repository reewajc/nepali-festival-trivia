import { APIGatewayProxyHandler } from 'aws-lambda';
import { GameService } from '../../services/game.service';
import { successResponse, errorResponse } from '../../shared/response';
import { verifyAdminToken } from '../../middleware/auth.middleware';

/**
 * Create a new game
 * POST /games
 */
export const createGameHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const admin = await verifyAdminToken(event);
    if (!admin) {
      return errorResponse('Unauthorized', 401);
    }

    const body = JSON.parse(event.body || '{}');
    const { questionIds } = body;

    if (!questionIds || !Array.isArray(questionIds) || questionIds.length === 0) {
      return errorResponse('questionIds array is required', 400);
    }

    const game = await GameService.createGame(admin.userId, questionIds);
    return successResponse(game, 201);
  } catch (error: any) {
    console.error('Error creating game:', error);
    return errorResponse(error.message || 'Failed to create game', 500);
  }
};

/**
 * Start a game
 * POST /games/:id/start
 */
export const startGameHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const admin = await verifyAdminToken(event);
    if (!admin) {
      return errorResponse('Unauthorized', 401);
    }

    const gameId = event.pathParameters?.id;
    if (!gameId) {
      return errorResponse('Game ID is required', 400);
    }

    await GameService.startGame(gameId);
    return successResponse({ message: 'Game started', gameId });
  } catch (error: any) {
    console.error('Error starting game:', error);
    return errorResponse(error.message || 'Failed to start game', 500);
  }
};

/**
 * Pause a game
 * POST /games/:id/pause
 */
export const pauseGameHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const admin = await verifyAdminToken(event);
    if (!admin) {
      return errorResponse('Unauthorized', 401);
    }

    const gameId = event.pathParameters?.id;
    if (!gameId) {
      return errorResponse('Game ID is required', 400);
    }

    await GameService.pauseGame(gameId);
    return successResponse({ message: 'Game paused', gameId });
  } catch (error: any) {
    console.error('Error pausing game:', error);
    return errorResponse(error.message || 'Failed to pause game', 500);
  }
};

/**
 * Resume a game
 * POST /games/:id/resume
 */
export const resumeGameHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const admin = await verifyAdminToken(event);
    if (!admin) {
      return errorResponse('Unauthorized', 401);
    }

    const gameId = event.pathParameters?.id;
    if (!gameId) {
      return errorResponse('Game ID is required', 400);
    }

    await GameService.resumeGame(gameId);
    return successResponse({ message: 'Game resumed', gameId });
  } catch (error: any) {
    console.error('Error resuming game:', error);
    return errorResponse(error.message || 'Failed to resume game', 500);
  }
};

/**
 * End a game
 * POST /games/:id/end
 */
export const endGameHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const admin = await verifyAdminToken(event);
    if (!admin) {
      return errorResponse('Unauthorized', 401);
    }

    const gameId = event.pathParameters?.id;
    if (!gameId) {
      return errorResponse('Game ID is required', 400);
    }

    const results = await GameService.endGame(gameId);
    return successResponse(results);
  } catch (error: any) {
    console.error('Error ending game:', error);
    return errorResponse(error.message || 'Failed to end game', 500);
  }
};

/**
 * Get game details
 * GET /games/:id
 */
export const getGameHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const gameId = event.pathParameters?.id;
    if (!gameId) {
      return errorResponse('Game ID is required', 400);
    }

    const game = await GameService.getGame(gameId);
    if (!game) {
      return errorResponse('Game not found', 404);
    }

    return successResponse(game);
  } catch (error: any) {
    console.error('Error getting game:', error);
    return errorResponse(error.message || 'Failed to get game', 500);
  }
};

/**
 * Get game leaderboard
 * GET /games/:id/leaderboard
 */
export const getLeaderboardHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const gameId = event.pathParameters?.id;
    if (!gameId) {
      return errorResponse('Game ID is required', 400);
    }

    const limit = event.queryStringParameters?.limit
      ? parseInt(event.queryStringParameters.limit)
      : 10;

    const leaderboard = await GameService.getLeaderboard(gameId, limit);
    return successResponse(leaderboard);
  } catch (error: any) {
    console.error('Error getting leaderboard:', error);
    return errorResponse(error.message || 'Failed to get leaderboard', 500);
  }
};
