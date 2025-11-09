import { APIGatewayProxyHandler } from 'aws-lambda';
import { LeaderboardService } from '../../services/leaderboard.service';
import { GameService } from '../../services/game.service';
import { successResponse, errorResponse } from '../../shared/response';

/**
 * Get leaderboard for a game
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

    const leaderboard = await LeaderboardService.getLeaderboardWithRanks(gameId, limit);
    return successResponse(leaderboard);
  } catch (error: any) {
    console.error('Error getting leaderboard:', error);
    return errorResponse(error.message || 'Failed to get leaderboard', 500);
  }
};

/**
 * Get player's rank and context
 * GET /games/:id/players/:playerId/rank
 */
export const getPlayerRankHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const gameId = event.pathParameters?.id;
    const playerId = event.pathParameters?.playerId;

    if (!gameId || !playerId) {
      return errorResponse('Game ID and Player ID are required', 400);
    }

    const rank = await GameService.getPlayerRank(gameId, playerId);
    if (rank === -1) {
      return errorResponse('Player not found in game', 404);
    }

    return successResponse({ gameId, playerId, rank });
  } catch (error: any) {
    console.error('Error getting player rank:', error);
    return errorResponse(error.message || 'Failed to get player rank', 500);
  }
};

/**
 * Get player's leaderboard context (surrounding players)
 * GET /games/:id/players/:playerId/context
 */
export const getPlayerContextHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const gameId = event.pathParameters?.id;
    const playerId = event.pathParameters?.playerId;

    if (!gameId || !playerId) {
      return errorResponse('Game ID and Player ID are required', 400);
    }

    const contextSize = event.queryStringParameters?.contextSize
      ? parseInt(event.queryStringParameters.contextSize)
      : 2;

    const context = await LeaderboardService.getPlayerLeaderboardContext(
      gameId,
      playerId,
      contextSize
    );
    return successResponse(context);
  } catch (error: any) {
    console.error('Error getting player context:', error);
    return errorResponse(error.message || 'Failed to get player context', 500);
  }
};

/**
 * Get player statistics
 * GET /games/:id/players/:playerId/stats
 */
export const getPlayerStatsHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const gameId = event.pathParameters?.id;
    const playerId = event.pathParameters?.playerId;

    if (!gameId || !playerId) {
      return errorResponse('Game ID and Player ID are required', 400);
    }

    const stats = await LeaderboardService.getPlayerStats(gameId, playerId);
    return successResponse(stats);
  } catch (error: any) {
    console.error('Error getting player stats:', error);
    return errorResponse(error.message || 'Failed to get player stats', 500);
  }
};

/**
 * Manually trigger leaderboard broadcast (admin only)
 * POST /games/:id/leaderboard/broadcast
 */
export const broadcastLeaderboardHandler: APIGatewayProxyHandler = async (event) => {
  try {
    const gameId = event.pathParameters?.id;
    if (!gameId) {
      return errorResponse('Game ID is required', 400);
    }

    await LeaderboardService.broadcastLeaderboardUpdate(gameId);
    return successResponse({ message: 'Leaderboard broadcast sent', gameId });
  } catch (error: any) {
    console.error('Error broadcasting leaderboard:', error);
    return errorResponse(error.message || 'Failed to broadcast leaderboard', 500);
  }
};
