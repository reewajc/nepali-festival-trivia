// Shared DynamoDB utilities

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  ScanCommand,
  BatchGetCommand,
  BatchWriteCommand,
} from '@aws-sdk/lib-dynamodb';

// Initialize DynamoDB client
const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    removeUndefinedValues: true,
  },
});

// Table names from environment variables
export const TABLES = {
  USERS: process.env.USERS_TABLE_NAME || '',
  GAMES: process.env.GAMES_TABLE_NAME || '',
  QUESTIONS: process.env.QUESTIONS_TABLE_NAME || '',
  ANSWERS: process.env.ANSWERS_TABLE_NAME || '',
  CONNECTIONS: process.env.CONNECTIONS_TABLE_NAME || '',
};

// Generic DynamoDB operations
export class DynamoDBService {
  /**
   * Get a single item from DynamoDB
   */
  static async get<T>(tableName: string, key: Record<string, any>): Promise<T | null> {
    const command = new GetCommand({
      TableName: tableName,
      Key: key,
    });

    const response = await docClient.send(command);
    return (response.Item as T) || null;
  }

  /**
   * Put an item into DynamoDB
   */
  static async put<T>(tableName: string, item: T): Promise<void> {
    const command = new PutCommand({
      TableName: tableName,
      Item: item as Record<string, any>,
    });

    await docClient.send(command);
  }

  /**
   * Update an item in DynamoDB
   */
  static async update<T>(
    tableName: string,
    key: Record<string, any>,
    updates: Record<string, any>
  ): Promise<T> {
    const updateExpressions: string[] = [];
    const expressionAttributeNames: Record<string, string> = {};
    const expressionAttributeValues: Record<string, any> = {};

    Object.keys(updates).forEach((field, index) => {
      const placeholder = `#field${index}`;
      const valuePlaceholder = `:value${index}`;
      updateExpressions.push(`${placeholder} = ${valuePlaceholder}`);
      expressionAttributeNames[placeholder] = field;
      expressionAttributeValues[valuePlaceholder] = updates[field];
    });

    const command = new UpdateCommand({
      TableName: tableName,
      Key: key,
      UpdateExpression: `SET ${updateExpressions.join(', ')}`,
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW',
    });

    const response = await docClient.send(command);
    return response.Attributes as T;
  }

  /**
   * Delete an item from DynamoDB
   */
  static async delete(tableName: string, key: Record<string, any>): Promise<void> {
    const command = new DeleteCommand({
      TableName: tableName,
      Key: key,
    });

    await docClient.send(command);
  }

  /**
   * Query items from DynamoDB
   */
  static async query<T>(
    tableName: string,
    keyConditionExpression: string,
    expressionAttributeValues: Record<string, any>,
    expressionAttributeNames?: Record<string, string>,
    indexName?: string
  ): Promise<T[]> {
    const command = new QueryCommand({
      TableName: tableName,
      KeyConditionExpression: keyConditionExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ExpressionAttributeNames: expressionAttributeNames,
      IndexName: indexName,
    });

    const response = await docClient.send(command);
    return (response.Items as T[]) || [];
  }

  /**
   * Scan items from DynamoDB (use sparingly)
   */
  static async scan<T>(tableName: string, filterExpression?: string, expressionAttributeValues?: Record<string, any>): Promise<T[]> {
    const command = new ScanCommand({
      TableName: tableName,
      FilterExpression: filterExpression,
      ExpressionAttributeValues: expressionAttributeValues,
    });

    const response = await docClient.send(command);
    return (response.Items as T[]) || [];
  }

  /**
   * Batch get items from DynamoDB
   */
  static async batchGet<T>(tableName: string, keys: Record<string, any>[]): Promise<T[]> {
    const command = new BatchGetCommand({
      RequestItems: {
        [tableName]: {
          Keys: keys,
        },
      },
    });

    const response = await docClient.send(command);
    return (response.Responses?.[tableName] as T[]) || [];
  }

  /**
   * Batch write items to DynamoDB
   */
  static async batchWrite(tableName: string, items: any[]): Promise<void> {
    const putRequests = items.map((item) => ({
      PutRequest: {
        Item: item,
      },
    }));

    const command = new BatchWriteCommand({
      RequestItems: {
        [tableName]: putRequests,
      },
    });

    await docClient.send(command);
  }

  /**
   * Put item with condition (for optimistic locking)
   */
  static async putWithCondition<T>(
    tableName: string,
    item: T,
    conditionExpression: string,
    expressionAttributeValues?: Record<string, any>,
    expressionAttributeNames?: Record<string, string>
  ): Promise<void> {
    const command = new PutCommand({
      TableName: tableName,
      Item: item as Record<string, any>,
      ConditionExpression: conditionExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ExpressionAttributeNames: expressionAttributeNames,
    });

    await docClient.send(command);
  }
}
