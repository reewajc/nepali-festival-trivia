import { APIGatewayProxyWebsocketHandlerV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { ApiGatewayManagementApiClient, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi';
import { AnswerService } from '../../services/answer.service';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const CONNECTIONS_TABLE_NAME = process.env.CONNECTIONS_TABLE_NAME!;
const WS_API_ENDPOINT = process.env.WS_API_ENDPOINT!;

const apiGatewayClient = new ApiGatewayManagementApiClient({
  endpoint: WS_API_ENDPOINT,
});

interface ClientMessage {
  type: 'join_game' | 'submit_answer' | 'ping' | 'leave_game' | 'identify';
  gameId?: string;
  playerId?: string;
  questionId?: string;
  answerId?: string;
  timestamp?: number;
}

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  console.log('WebSocket Message Event:', JSON.stringify(event, null, 2));

  const connectionId = event.requestContext.connectionId;
  const body = event.body ? JSON.parse(event.body) : {};
  const message: ClientMessage = body;

  try {
    switch (message.type) {
      case 'ping':
        await handlePing(connectionId);
        await sendToConnection(connectionId, { type: 'pong' });
        break;

      case 'join_game':
        if (!message.gameId || !message.playerId) {
          await sendToConnection(connectionId, {
            type: 'error',
            message: 'Missing gameId or playerId',
          });
          break;
        }
        await handleJoinGame(connectionId, message.gameId, message.playerId);
        break;
      
      case 'identify':
        // Allow client to set player ID after connection
        if (!message.playerId) {
          await sendToConnection(connectionId, {
            type: 'error',
            message: 'Missing playerId',
          });
          break;
        }
        await handleIdentify(connectionId, message.playerId);
        break;

      case 'submit_answer':
        if (!message.gameId || !message.playerId || !message.questionId || !message.answerId || !message.timestamp) {
          await sendToConnection(connectionId, {
            type: 'error',
            message: 'Missing required fields for answer submission',
          });
          break;
        }
        await handleSubmitAnswer(
          connectionId,
          message.gameId,
          message.playerId,
          message.questionId,
          message.answerId,
          message.timestamp
        );
        break;

      case 'leave_game':
        if (!message.gameId) {
          await sendToConnection(connectionId, {
            type: 'error',
            message: 'Missing gameId',
          });
          break;
        }
        await handleLeaveGame(connectionId, message.gameId);
        break;

      default:
        await sendToConnection(connectionId, {
          type: 'error',
          message: 'Unknown message type',
        });
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Message processed' }),
    };
  } catch (error) {
    console.error('Error processing message:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Failed to process message' }),
    };
  }
};

async function handlePing(connectionId: string): Promise<void> {
  await docClient.send(
    new UpdateCommand({
      TableName: CONNECTIONS_TABLE_NAME,
      Key: {
        PK: `CONNECTION#${connectionId}`,
        SK: 'METADATA',
      },
      UpdateExpression: 'SET lastPingAt = :now',
      ExpressionAttributeValues: {
        ':now': Date.now(),
      },
    })
  );
}

async function handleIdentify(connectionId: string, playerId: string): Promise<void> {
  const now = Date.now();
  await docClient.send(
    new UpdateCommand({
      TableName: CONNECTIONS_TABLE_NAME,
      Key: {
        PK: `CONNECTION#${connectionId}`,
        SK: 'METADATA',
      },
      UpdateExpression: 'SET playerId = :playerId, GSI1PK = :gsi1pk, lastPingAt = :now',
      ExpressionAttributeValues: {
        ':playerId': playerId,
        ':gsi1pk': `PLAYER#${playerId}`,
        ':now': now,
      },
    })
  );

  await sendToConnection(connectionId, {
    type: 'identified',
    playerId,
  });
}

async function handleJoinGame(connectionId: string, gameId: string, playerId: string): Promise<void> {
  await docClient.send(
    new UpdateCommand({
      TableName: CONNECTIONS_TABLE_NAME,
      Key: {
        PK: `CONNECTION#${connectionId}`,
        SK: 'METADATA',
      },
      UpdateExpression: 'SET gameId = :gameId, playerId = :playerId, GSI1PK = :gsi1pk',
      ExpressionAttributeValues: {
        ':gameId': gameId,
        ':playerId': playerId,
        ':gsi1pk': `PLAYER#${playerId}`,
      },
    })
  );

  await sendToConnection(connectionId, {
    type: 'joined_game',
    gameId,
  });
}

async function handleLeaveGame(connectionId: string, gameId: string): Promise<void> {
  await docClient.send(
    new UpdateCommand({
      TableName: CONNECTIONS_TABLE_NAME,
      Key: {
        PK: `CONNECTION#${connectionId}`,
        SK: 'METADATA',
      },
      UpdateExpression: 'SET gameId = :null',
      ExpressionAttributeValues: {
        ':null': null,
      },
    })
  );

  await sendToConnection(connectionId, {
    type: 'left_game',
    gameId,
  });
}

async function handleSubmitAnswer(
  connectionId: string,
  gameId: string,
  playerId: string,
  questionId: string,
  answerId: string,
  timestamp: number
): Promise<void> {
  try {
    const result = await AnswerService.submitAnswer(gameId, playerId, questionId, answerId, timestamp);
    // Feedback is sent by the service, no need to send again here
    console.log(`Answer submitted successfully for player ${playerId}`);
  } catch (error: any) {
    console.error('Error handling answer submission:', error);
    await sendToConnection(connectionId, {
      type: 'error',
      message: error.message || 'Failed to submit answer',
    });
  }
}

async function sendToConnection(connectionId: string, data: any): Promise<void> {
  try {
    await apiGatewayClient.send(
      new PostToConnectionCommand({
        ConnectionId: connectionId,
        Data: Buffer.from(JSON.stringify(data)),
      })
    );
  } catch (error: any) {
    if (error.statusCode === 410) {
      console.log(`Connection ${connectionId} is gone, cleaning up`);
      // Connection is stale, remove it
      await docClient.send(
        new DeleteCommand({
          TableName: CONNECTIONS_TABLE_NAME,
          Key: {
            PK: `CONNECTION#${connectionId}`,
            SK: 'METADATA',
          },
        })
      );
    } else {
      throw error;
    }
  }
}
