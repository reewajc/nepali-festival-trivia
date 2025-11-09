// Player registration service

import { v4 as uuidv4 } from 'uuid';
import { DynamoDBService, TABLES } from '../shared/dynamodb';
import { User } from '../shared/types';
import { ConflictError, ValidationError } from '../shared/errors';
import { isValidUsername, isValidEmail } from '../shared/validation';

export interface RegisterPlayerInput {
  username: string;
  email?: string;
}

export interface PlayerProfile {
  userId: string;
  username: string;
  email?: string;
  createdAt: number;
}

export class RegistrationService {
  /**
   * Register a new player
   */
  static async registerPlayer(input: RegisterPlayerInput): Promise<PlayerProfile> {
    const { username, email } = input;

    // Validate username format
    if (!isValidUsername(username)) {
      throw new ValidationError(
        'Username must be 3-20 characters and contain only letters, numbers, underscores, and hyphens'
      );
    }

    // Validate email if provided
    if (email && !isValidEmail(email)) {
      throw new ValidationError('Invalid email format');
    }

    // Check username availability
    const isAvailable = await this.checkUsernameAvailability(username);
    if (!isAvailable) {
      throw new ConflictError('Username already taken');
    }

    // Create player user
    const userId = uuidv4();
    const now = Date.now();

    const user: User = {
      PK: `USER#${userId}`,
      SK: 'PROFILE',
      userId,
      username,
      email,
      role: 'player',
      createdAt: now,
      lastActive: now,
      GSI1PK: `USERNAME#${username}`,
      GSI1SK: 'USER',
    };

    // Store in DynamoDB with condition to prevent race conditions
    try {
      await DynamoDBService.putWithCondition(
        TABLES.USERS,
        user,
        'attribute_not_exists(PK)',
      );
    } catch (error) {
      if ((error as any).name === 'ConditionalCheckFailedException') {
        throw new ConflictError('User already exists');
      }
      throw error;
    }

    return {
      userId,
      username,
      email,
      createdAt: now,
    };
  }

  /**
   * Check if username is available
   */
  static async checkUsernameAvailability(username: string): Promise<boolean> {
    const users = await DynamoDBService.query<User>(
      TABLES.USERS,
      'GSI1PK = :gsi1pk AND GSI1SK = :gsi1sk',
      {
        ':gsi1pk': `USERNAME#${username}`,
        ':gsi1sk': 'USER',
      },
      undefined,
      'GSI1'
    );

    return users.length === 0;
  }

  /**
   * Get player profile by ID
   */
  static async getPlayer(playerId: string): Promise<PlayerProfile | null> {
    const user = await DynamoDBService.get<User>(
      TABLES.USERS,
      { PK: `USER#${playerId}`, SK: 'PROFILE' }
    );

    if (!user || user.role !== 'player') {
      return null;
    }

    return {
      userId: user.userId,
      username: user.username,
      email: user.email,
      createdAt: user.createdAt,
    };
  }
}
