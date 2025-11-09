// Input validation utilities

import { ValidationError } from './errors';

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate username format
 * - 3-20 characters
 * - Alphanumeric, underscores, and hyphens only
 */
export const isValidUsername = (username: string): boolean => {
  const usernameRegex = /^[a-zA-Z0-9_-]{3,20}$/;
  return usernameRegex.test(username);
};

/**
 * Validate required fields in an object
 */
export const validateRequiredFields = (
  data: Record<string, any>,
  requiredFields: string[]
): void => {
  const missingFields = requiredFields.filter(
    (field) => data[field] === undefined || data[field] === null || data[field] === ''
  );

  if (missingFields.length > 0) {
    throw new ValidationError(
      `Missing required fields: ${missingFields.join(', ')}`
    );
  }
};

/**
 * Validate time window for questions (5-60 seconds)
 */
export const isValidTimeWindow = (timeWindow: number): boolean => {
  return Number.isInteger(timeWindow) && timeWindow >= 5 && timeWindow <= 60;
};

/**
 * Validate question has exactly 4 options
 */
export const hasValidOptionCount = (options: any[]): boolean => {
  return Array.isArray(options) && options.length === 4;
};

/**
 * Parse and validate JSON body from API Gateway event
 */
export const parseBody = <T>(body: string | null): T => {
  if (!body) {
    throw new ValidationError('Request body is required');
  }

  try {
    return JSON.parse(body) as T;
  } catch (error) {
    throw new ValidationError('Invalid JSON in request body');
  }
};
