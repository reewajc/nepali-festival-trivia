// Admin login handler

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { AuthService } from '../../services/auth.service';
import {
  withErrorHandling,
  withCORS,
  withLogging,
  compose,
  parseBody,
  validateRequiredFields,
  successResponse,
} from '../../shared';

interface LoginRequest {
  username: string;
  password: string;
}

const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  // Parse and validate request body
  const body = parseBody<LoginRequest>(event.body);
  validateRequiredFields(body, ['username', 'password']);

  // Authenticate admin
  const authToken = await AuthService.loginAdmin(body.username, body.password);

  return successResponse({
    token: authToken.token,
    expiresIn: authToken.expiresIn,
    userId: authToken.userId,
    role: authToken.role,
  });
};

// Apply middleware
export const loginHandler = compose(
  withErrorHandling,
  withCORS,
  withLogging
)(handler);
