// Authentication service

import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { DynamoDBService, TABLES } from '../shared/dynamodb';
import { AdminUser, User } from '../shared/types';
import { UnauthorizedError } from '../shared/errors';

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-change-in-production';
const JWT_EXPIRATION = '1h';
const BCRYPT_ROUNDS = 12;

export interface AuthToken {
  token: string;
  expiresIn: string;
  userId: string;
  role: string;
}

export interface SessionToken {
  token: string;
  playerId: string;
}

export interface JWTPayload {
  userId: string;
  role: string;
  iat: number;
  exp: number;
}

export class AuthService {
  /**
   * Admin login with username and password
   */
  static async loginAdmin(username: string, password: string): Promise<AuthToken> {
    // Query user by username using GSI
    const users = await DynamoDBService.query<AdminUser>(
      TABLES.USERS,
      'GSI1PK = :gsi1pk AND GSI1SK = :gsi1sk',
      {
        ':gsi1pk': `USERNAME#${username}`,
        ':gsi1sk': 'USER',
      },
      undefined,
      'GSI1'
    );

    if (users.length === 0) {
      throw new UnauthorizedError('Invalid username or password');
    }

    const user = users[0];

    // Verify user is admin
    if (user.role !== 'admin') {
      throw new UnauthorizedError('Invalid username or password');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid username or password');
    }

    // Update last active timestamp
    await DynamoDBService.update(
      TABLES.USERS,
      { PK: user.PK, SK: user.SK },
      { lastActive: Date.now() }
    );

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.userId,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRATION }
    );

    return {
      token,
      expiresIn: JWT_EXPIRATION,
      userId: user.userId,
      role: user.role,
    };
  }

  /**
   * Validate JWT token
   */
  static async validateToken(token: string): Promise<JWTPayload> {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
      return decoded;
    } catch (error) {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }

  /**
   * Create player session token (simple UUID-based token)
   */
  static async createPlayerSession(playerId: string): Promise<SessionToken> {
    // Verify player exists
    const player = await DynamoDBService.get<User>(
      TABLES.USERS,
      { PK: `USER#${playerId}`, SK: 'PROFILE' }
    );

    if (!player) {
      throw new UnauthorizedError('Player not found');
    }

    // Generate session token (simple UUID for players)
    const token = uuidv4();

    return {
      token,
      playerId,
    };
  }

  /**
   * Validate player session token
   * For simplicity, we're using the playerId as the token
   * In production, you'd want to store sessions in DynamoDB
   */
  static async validatePlayerSession(token: string): Promise<string> {
    // For now, we'll treat the token as the playerId
    // In production, you'd look up the session in DynamoDB
    const player = await DynamoDBService.get<User>(
      TABLES.USERS,
      { PK: `USER#${token}`, SK: 'PROFILE' }
    );

    if (!player) {
      throw new UnauthorizedError('Invalid session');
    }

    return player.userId;
  }

  /**
   * Hash password for admin user creation
   */
  static async hashPassword(password: string): Promise<{ hash: string; salt: string }> {
    const salt = await bcrypt.genSalt(BCRYPT_ROUNDS);
    const hash = await bcrypt.hash(password, salt);
    return { hash, salt };
  }

  /**
   * Extract token from Authorization header
   */
  static extractTokenFromHeader(authHeader: string | undefined): string {
    if (!authHeader) {
      throw new UnauthorizedError('Authorization header missing');
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw new UnauthorizedError('Invalid authorization header format');
    }

    return parts[1];
  }
}
