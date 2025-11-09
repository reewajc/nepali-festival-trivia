// Response formatting utilities

import { APIGatewayProxyResult } from 'aws-lambda';

/**
 * Create a successful JSON response
 */
export const successResponse = (
  data: any,
  statusCode = 200
): APIGatewayProxyResult => {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
    body: JSON.stringify(data),
  };
};

/**
 * Create an error response
 */
export const errorResponse = (
  message: string,
  statusCode = 500
): APIGatewayProxyResult => {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
    body: JSON.stringify({
      error: message,
    }),
  };
};

/**
 * Create a created response (201)
 */
export const createdResponse = (data: any): APIGatewayProxyResult => {
  return successResponse(data, 201);
};

/**
 * Create a no content response (204)
 */
export const noContentResponse = (): APIGatewayProxyResult => {
  return {
    statusCode: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
    },
    body: '',
  };
};

/**
 * Create a bad request response (400)
 */
export const badRequestResponse = (message: string): APIGatewayProxyResult => {
  return errorResponse(message, 400);
};

/**
 * Create an unauthorized response (401)
 */
export const unauthorizedResponse = (message = 'Unauthorized'): APIGatewayProxyResult => {
  return errorResponse(message, 401);
};

/**
 * Create a forbidden response (403)
 */
export const forbiddenResponse = (message = 'Forbidden'): APIGatewayProxyResult => {
  return errorResponse(message, 403);
};

/**
 * Create a not found response (404)
 */
export const notFoundResponse = (message: string): APIGatewayProxyResult => {
  return errorResponse(message, 404);
};

/**
 * Create a conflict response (409)
 */
export const conflictResponse = (message: string): APIGatewayProxyResult => {
  return errorResponse(message, 409);
};
