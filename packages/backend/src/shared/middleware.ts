// Middleware utilities for Lambda handlers

import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { AppError } from './errors';

export type LambdaHandler = (
  event: APIGatewayProxyEvent
) => Promise<APIGatewayProxyResult>;

/**
 * Error handling middleware wrapper
 * Catches errors and formats them into proper API responses
 */
export const withErrorHandling = (handler: LambdaHandler): LambdaHandler => {
  return async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
      return await handler(event);
    } catch (error) {
      console.error('Error in Lambda handler:', error);

      if (error instanceof AppError) {
        return {
          statusCode: error.statusCode,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
          body: JSON.stringify({
            error: error.message,
          }),
        };
      }

      // Handle DynamoDB conditional check failures
      if ((error as any).name === 'ConditionalCheckFailedException') {
        return {
          statusCode: 409,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
          body: JSON.stringify({
            error: 'Resource conflict',
          }),
        };
      }

      // Handle unknown errors
      return {
        statusCode: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        body: JSON.stringify({
          error: 'Internal server error',
        }),
      };
    }
  };
};

/**
 * CORS middleware wrapper
 * Adds CORS headers to responses
 */
export const withCORS = (handler: LambdaHandler): LambdaHandler => {
  return async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    const response = await handler(event);

    return {
      ...response,
      headers: {
        ...response.headers,
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,Authorization',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      },
    };
  };
};

/**
 * Request logging middleware
 * Logs incoming requests for debugging
 */
export const withLogging = (handler: LambdaHandler): LambdaHandler => {
  return async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    console.log('Incoming request:', {
      path: event.path,
      method: event.httpMethod,
      queryParams: event.queryStringParameters,
      pathParams: event.pathParameters,
    });

    const response = await handler(event);

    console.log('Response:', {
      statusCode: response.statusCode,
    });

    return response;
  };
};

/**
 * Compose multiple middleware functions
 */
export const compose = (...middlewares: ((handler: LambdaHandler) => LambdaHandler)[]): ((handler: LambdaHandler) => LambdaHandler) => {
  return (handler: LambdaHandler) => {
    return middlewares.reduceRight((acc, middleware) => middleware(acc), handler);
  };
};
