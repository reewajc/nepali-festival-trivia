// Get player profile handler

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { RegistrationService } from '../../services/registration.service';
import {
  withErrorHandling,
  withCORS,
  withLogging,
  compose,
  successResponse,
  notFoundResponse,
} from '../../shared';

const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const playerId = event.pathParameters?.id;

  if (!playerId) {
    return notFoundResponse('Player ID is required');
  }

  // Get player profile
  const player = await RegistrationService.getPlayer(playerId);

  if (!player) {
    return notFoundResponse('Player not found');
  }

  return successResponse({
    userId: player.userId,
    username: player.username,
    email: player.email,
    createdAt: player.createdAt,
  });
};

// Apply middleware
export const getPlayerHandler = compose(
  withErrorHandling,
  withCORS,
  withLogging
)(handler);
