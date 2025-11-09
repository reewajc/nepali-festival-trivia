import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, GetCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { ApiGatewayManagementApiClient, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const CONNECTIONS_TABLE_NAME = process.env.CONNECTIONS_TABLE_NAME!;
const GAMES_TABLE_NAME = process.env.GAMES_TABLE_NAME!;
const WS_API_ENDPOINT = process.env.WS_API_ENDPOINT!;

let apiGatewayClient: ApiGatewayManagementApiClient;

// Initialize API Gateway client lazily
function getApiGatewayClient(): ApiGatewayManagementApiClient {
  if (!apiGatewayClient) {
    apiGatewayClient = new ApiGatewayManagementApiClient({
      endpoint: WS_API_ENDPOINT,
    });
  }
  return apiGatewayClient;
}

export interface Connection {
  connectionId: string;
  playerId: string;
  gameId?: string;
  connectedAt: number;
  lastPingAt: number;
}

export interface ServerMessage {
  type: string;
  [key: string]: any;
}

/**
 * WebSocket Connection Manager Service
 * Handles connection tracking and message broadcasting
 */
export class WebSocketService {
  /**
   * Get all connections for a specific game
   */
  static async getGameConnections(gameId: string): Promise<Connection[]> {
    try {
      // Query all connections and filter by gameId
      // Note: In production, consider adding a GSI for gameId lookups
      const result = await docClient.send(
        new QueryCommand({
          TableName: CONNECTIONS_TABLE_NAME,
          IndexName: 'GSI1',
          KeyConditionExpression: 'begins_with(GSI1PK, :prefix)',
          ExpressionAttributeValues: {
            ':prefix': 'PLAYER#',
          },
        })
      );

      const connections = (result.Items || []) as Connection[];
      return connections.filter((conn) => conn.gameId === gameId);
    } catch (error) {
      console.error('Error getting game connections:', error);
      throw error;
    }
  }

  /**
   * Get all connections for a specific player
   */
  static async getPlayerConnections(playerId: string): Promise<Connection[]> {
    try {
      const result = await docClient.send(
        new QueryCommand({
          TableName: CONNECTIONS_TABLE_NAME,
          IndexName: 'GSI1',
          KeyConditionExpression: 'GSI1PK = :pk',
          ExpressionAttributeValues: {
            ':pk': `PLAYER#${playerId}`,
          },
        })
      );

      return (result.Items || []) as Connection[];
    } catch (error) {
      console.error('Error getting player connections:', error);
      throw error;
    }
  }

  /**
   * Get a specific connection by connectionId
   */
  static async getConnection(connectionId: string): Promise<Connection | null> {
    try {
      const result = await docClient.send(
        new GetCommand({
          TableName: CONNECTIONS_TABLE_NAME,
          Key: {
            PK: `CONNECTION#${connectionId}`,
            SK: 'METADATA',
          },
        })
      );

      return result.Item ? (result.Item as Connection) : null;
    } catch (error) {
      console.error('Error getting connection:', error);
      throw error;
    }
  }

  /**
   * Validate if a connection exists and is active
   */
  static async validateConnection(connectionId: string): Promise<boolean> {
    try {
      const connection = await this.getConnection(connectionId);
      if (!connection) {
        return false;
      }

      // Check if connection is stale (no ping in last 5 minutes)
      const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
      if (connection.lastPingAt < fiveMinutesAgo) {
        console.log(`Connection ${connectionId} is stale, removing`);
        await this.removeConnection(connectionId);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error validating connection:', error);
      return false;
    }
  }

  /**
   * Remove a connection from the database
   */
  static async removeConnection(connectionId: string): Promise<void> {
    try {
      await docClient.send(
        new DeleteCommand({
          TableName: CONNECTIONS_TABLE_NAME,
          Key: {
            PK: `CONNECTION#${connectionId}`,
            SK: 'METADATA',
          },
        })
      );
      console.log(`Connection ${connectionId} removed`);
    } catch (error) {
      console.error('Error removing connection:', error);
      throw error;
    }
  }

  /**
   * Send a message to a specific connection
   */
  static async sendToConnection(connectionId: string, message: ServerMessage): Promise<boolean> {
    try {
      const apiGateway = getApiGatewayClient();
      await apiGateway.send(
        new PostToConnectionCommand({
          ConnectionId: connectionId,
          Data: Buffer.from(JSON.stringify(message)),
        })
      );
      console.log(`Message sent to connection ${connectionId}:`, message.type);
      return true;
    } catch (error: any) {
      if (error.statusCode === 410 || error.name === 'GoneException') {
        console.log(`Connection ${connectionId} is gone, cleaning up`);
        await this.removeConnection(connectionId);
        return false;
      }
      console.error(`Error sending to connection ${connectionId}:`, error);
      throw error;
    }
  }

  /**
   * Send a message to a specific player (all their connections)
   */
  static async sendToPlayer(playerId: string, message: ServerMessage): Promise<number> {
    try {
      const connections = await this.getPlayerConnections(playerId);
      let successCount = 0;

      for (const connection of connections) {
        const success = await this.sendToConnection(connection.connectionId, message);
        if (success) {
          successCount++;
        }
      }

      console.log(`Message sent to ${successCount}/${connections.length} connections for player ${playerId}`);
      return successCount;
    } catch (error) {
      console.error(`Error sending to player ${playerId}:`, error);
      throw error;
    }
  }

  /**
   * Broadcast a message to all players in a game
   */
  static async broadcastToGame(gameId: string, message: ServerMessage): Promise<number> {
    try {
      const connections = await this.getGameConnections(gameId);
      let successCount = 0;
      const errors: string[] = [];

      // Send messages in parallel for better performance
      const results = await Promise.allSettled(
        connections.map((connection) => this.sendToConnection(connection.connectionId, message))
      );

      results.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          successCount++;
        } else if (result.status === 'rejected') {
          errors.push(`Connection ${connections[index].connectionId}: ${result.reason}`);
        }
      });

      if (errors.length > 0) {
        console.error(`Errors broadcasting to game ${gameId}:`, errors);
      }

      console.log(
        `Broadcast to game ${gameId}: ${successCount}/${connections.length} connections successful`
      );
      return successCount;
    } catch (error) {
      console.error(`Error broadcasting to game ${gameId}:`, error);
      throw error;
    }
  }

  /**
   * Get the count of active players in a game
   */
  static async getGamePlayerCount(gameId: string): Promise<number> {
    try {
      const connections = await this.getGameConnections(gameId);
      // Count unique players
      const uniquePlayers = new Set(connections.map((conn) => conn.playerId));
      return uniquePlayers.size;
    } catch (error) {
      console.error(`Error getting player count for game ${gameId}:`, error);
      throw error;
    }
  }
}
