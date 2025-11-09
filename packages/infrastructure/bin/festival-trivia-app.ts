#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { DatabaseStack } from '../lib/database-stack';
import { LambdaStack } from '../lib/lambda-stack';
import { ApiStack } from '../lib/api-stack';
import { FrontendStack } from '../lib/frontend-stack';
import { PipelineStack } from '../lib/pipeline-stack';
import { MonitoringStack } from '../lib/monitoring-stack';

const app = new cdk.App();

// Get environment configuration from context
const envName = app.node.tryGetContext('environment') || 'dev';
const envConfig = app.node.tryGetContext('environments')?.[envName];

if (!envConfig) {
  throw new Error(`Environment configuration not found for: ${envName}`);
}

const env = {
  account: envConfig.account || process.env.CDK_DEFAULT_ACCOUNT,
  region: envConfig.region || process.env.CDK_DEFAULT_REGION || 'us-east-1',
};

const stackPrefix = `FestivalTrivia-${envName}`;

// Database Stack
const databaseStack = new DatabaseStack(app, `${stackPrefix}-Database`, {
  env,
  stackName: `${stackPrefix}-Database`,
  description: 'DynamoDB tables for Festival Trivia App',
});

// Lambda Stack
const lambdaStack = new LambdaStack(app, `${stackPrefix}-Lambda`, {
  env,
  stackName: `${stackPrefix}-Lambda`,
  description: 'Lambda functions for Festival Trivia App',
  usersTable: databaseStack.usersTable,
  gamesTable: databaseStack.gamesTable,
  questionsTable: databaseStack.questionsTable,
  answersTable: databaseStack.answersTable,
  connectionsTable: databaseStack.connectionsTable,
});

// API Stack
const apiStack = new ApiStack(app, `${stackPrefix}-Api`, {
  env,
  stackName: `${stackPrefix}-Api`,
  description: 'API Gateway (REST + WebSocket) for Festival Trivia App',
  authHandler: lambdaStack.authHandler,
  registrationHandler: lambdaStack.registrationHandler,
  getPlayerHandler: lambdaStack.getPlayerHandler,
  createQuestionHandler: lambdaStack.createQuestionHandler,
  updateQuestionHandler: lambdaStack.updateQuestionHandler,
  deleteQuestionHandler: lambdaStack.deleteQuestionHandler,
  getQuestionHandler: lambdaStack.getQuestionHandler,
  listQuestionsHandler: lambdaStack.listQuestionsHandler,
  wsConnectHandler: lambdaStack.wsConnectHandler,
  wsDisconnectHandler: lambdaStack.wsDisconnectHandler,
  wsMessageHandler: lambdaStack.wsMessageHandler,
  connectionsTable: databaseStack.connectionsTable,
});

// Frontend Stack
const frontendStack = new FrontendStack(app, `${stackPrefix}-Frontend`, {
  env,
  stackName: `${stackPrefix}-Frontend`,
  description: 'S3 + CloudFront for Festival Trivia App',
  domainName: envConfig.domainName,
  apiEndpoint: apiStack.restApiUrl,
  wsEndpoint: apiStack.wsApiUrl,
  certificateArn: envConfig.certificateArn,
  hostedZoneId: envConfig.hostedZoneId,
  hostedZoneName: envConfig.hostedZoneName,
});

// Monitoring Stack
const monitoringStack = new MonitoringStack(app, `${stackPrefix}-Monitoring`, {
  env,
  stackName: `${stackPrefix}-Monitoring`,
  description: 'CloudWatch monitoring and alarms for Festival Trivia App',
  lambdaFunctions: [
    lambdaStack.authHandler,
    lambdaStack.registrationHandler,
    lambdaStack.getPlayerHandler,
    lambdaStack.createQuestionHandler,
    lambdaStack.updateQuestionHandler,
    lambdaStack.deleteQuestionHandler,
    lambdaStack.getQuestionHandler,
    lambdaStack.listQuestionsHandler,
    lambdaStack.gameControllerHandler,
    lambdaStack.wsConnectHandler,
    lambdaStack.wsDisconnectHandler,
    lambdaStack.wsMessageHandler,
  ],
  restApiId: apiStack.restApiId,
  restApiName: apiStack.restApiName,
  wsApiId: apiStack.wsApiId,
  wsApiName: apiStack.wsApiName,
  tables: [
    databaseStack.usersTable,
    databaseStack.gamesTable,
    databaseStack.questionsTable,
    databaseStack.answersTable,
    databaseStack.connectionsTable,
  ],
  alarmEmail: envConfig.alarmEmail || envConfig.notificationEmail,
  environment: envName,
});

// Pipeline Stack (only for prod)
if (envName === 'prod') {
  new PipelineStack(app, `${stackPrefix}-Pipeline`, {
    env,
    stackName: `${stackPrefix}-Pipeline`,
    description: 'CI/CD Pipeline for Festival Trivia App',
    githubOwner: envConfig.githubOwner,
    githubRepo: envConfig.githubRepo,
    githubBranch: envConfig.githubBranch || 'main',
    notificationEmail: envConfig.notificationEmail,
  });
}

// Add tags to all stacks
cdk.Tags.of(app).add('Project', 'FestivalTriviaApp');
cdk.Tags.of(app).add('Environment', envName);
