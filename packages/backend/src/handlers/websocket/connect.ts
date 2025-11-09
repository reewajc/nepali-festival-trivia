import { APIGatewayProxyWebsocketHandlerV2, APIGatewayProxyWebsocketEventV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const CONNECTIONS_TABLE_NAME = process.env.CONNECTIONS_TABLE_NAME!;

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event: APIGatewayProxyWebsocketEventV2) => {
  console.log('WebSocket Connect Event:', JSON.stringify(event, null, 2));

  const connectionId = event.requestContext.connectionId;
  
  // For WebSocket API Gateway v2, query parameters are not directly available in the event
  // They need to be passed via the connection URL or extracted from headers
  // For now, we'll extract from the event if available, or require them to be sent in first message
  const playerId = (event as any).queryStringParameters?.playerId;
  const gameId = (event as any).queryStringParameters?.gameId;

  if (!playerId) {
    console.warn('No playerId provided during connection - will be set on first message');
    // Allow connection but mark as incomplete
  }

  try {
    const now = Date.now();
    const ttl = Math.floor(now / 1000) + 86400; // 24 hours from now

    await docClient.send(
      new PutCommand({
        TableName: CONNECTIONS_TABLE_NAME,
        Item: {
          PK: `CONNECTION#${connectionId}`,
          SK: 'METADATA',
          connectionId,
          playerId: playerId || 'PENDING',
          gameId: gameId || null,
          connectedAt: now,
          lastPingAt: now,
          GSI1PK: playerId ? `PLAYER#${playerId}` : `PENDING#${connectionId}`,
          GSI1SK: now.toString(),
          ttl,
        },
      })
    );

    console.log(`Connection ${connectionId} stored${playerId ? ` for player ${playerId}` : ' (pending player ID)'}`);

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Connected' }),
    };
  } catch (error) {
    console.error('Error storing connection:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Failed to connect' }),
    };
  }
};
