// Authentication middleware for Lambda handlers

import { APIGatewayProxyEvent } from 'aws-lambda';
import { AuthService } from '../services/auth.service';
import { UnauthorizedError, ForbiddenError } from '../shared/errors';

/**
 * Verify JWT token and attach user info to event
 */
export const verifyAdminToken = async (event: APIGatewayProxyEvent): Promise<{ userId: string; role: string }> => {
  const authHeader = event.headers.Authorization || event.headers.authorization;
  const token = AuthService.extractTokenFromHeader(authHeader);
  
  const payload = await AuthService.validateToken(token);
  
  if (payload.role !== 'admin') {
    throw new ForbiddenError('Admin access required');
  }
  
  return {
    userId: payload.userId,
    role: payload.role,
  };
};

/**
 * Verify player session token
 */
export const verifyPlayerToken = async (event: APIGatewayProxyEvent): Promise<string> => {
  const authHeader = event.headers.Authorization || event.headers.authorization;
  const token = AuthService.extractTokenFromHeader(authHeader);
  
  const playerId = await AuthService.validatePlayerSession(token);
  return playerId;
};

/**
 * Extract user info from event (after middleware has run)
 * This is a helper for handlers that need user context
 */
export interface AuthContext {
  userId: string;
  role: string;
}

export const getAuthContext = (event: any): AuthContext => {
  if (!event.requestContext?.authorizer) {
    throw new UnauthorizedError('Authentication required');
  }
  
  return {
    userId: event.requestContext.authorizer.userId,
    role: event.requestContext.authorizer.role,
  };
};
