import { APIGatewayProxyWebsocketHandlerV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, DeleteCommand, GetCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const CONNECTIONS_TABLE_NAME = process.env.CONNECTIONS_TABLE_NAME!;

export const handler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  console.log('WebSocket Disconnect Event:', JSON.stringify(event, null, 2));

  const connectionId = event.requestContext.connectionId;

  try {
    // Get connection details before deleting
    const getResult = await docClient.send(
      new GetCommand({
        TableName: CONNECTIONS_TABLE_NAME,
        Key: {
          PK: `CONNECTION#${connectionId}`,
          SK: 'METADATA',
        },
      })
    );

    if (getResult.Item) {
      console.log(`Disconnecting player ${getResult.Item.playerId} from connection ${connectionId}`);
    }

    // Delete connection from table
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

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Disconnected' }),
    };
  } catch (error) {
    console.error('Error removing connection:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Failed to disconnect' }),
    };
  }
};
