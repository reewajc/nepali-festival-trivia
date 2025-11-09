// Player registration handler

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { RegistrationService } from '../../services/registration.service';
import {
  withErrorHandling,
  withCORS,
  withLogging,
  compose,
  parseBody,
  validateRequiredFields,
  createdResponse,
} from '../../shared';

interface RegisterRequest {
  username: string;
  email?: string;
}

const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  // Parse and validate request body
  const body = parseBody<RegisterRequest>(event.body);
  validateRequiredFields(body, ['username']);

  // Register player
  const player = await RegistrationService.registerPlayer({
    username: body.username,
    email: body.email,
  });

  return createdResponse({
    userId: player.userId,
    username: player.username,
    email: player.email,
    createdAt: player.createdAt,
  });
};

// Apply middleware
export const registerHandler = compose(
  withErrorHandling,
  withCORS,
  withLogging
)(handler);
