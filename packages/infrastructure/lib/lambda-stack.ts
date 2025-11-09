import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';
import * as path from 'path';

interface LambdaStackProps extends cdk.StackProps {
  usersTable: dynamodb.Table;
  gamesTable: dynamodb.Table;
  questionsTable: dynamodb.Table;
  answersTable: dynamodb.Table;
  connectionsTable: dynamodb.Table;
}

export class LambdaStack extends cdk.Stack {
  public readonly authHandler: lambda.Function;
  public readonly registrationHandler: lambda.Function;
  public readonly getPlayerHandler: lambda.Function;
  public readonly createQuestionHandler: lambda.Function;
  public readonly updateQuestionHandler: lambda.Function;
  public readonly deleteQuestionHandler: lambda.Function;
  public readonly getQuestionHandler: lambda.Function;
  public readonly listQuestionsHandler: lambda.Function;
  public readonly gameControllerHandler: lambda.Function;
  public readonly wsConnectHandler: lambda.Function;
  public readonly wsDisconnectHandler: lambda.Function;
  public readonly wsMessageHandler: lambda.Function;

  constructor(scope: Construct, id: string, props: LambdaStackProps) {
    super(scope, id, props);

    const commonEnvironment = {
      USERS_TABLE_NAME: props.usersTable.tableName,
      GAMES_TABLE_NAME: props.gamesTable.tableName,
      QUESTIONS_TABLE_NAME: props.questionsTable.tableName,
      ANSWERS_TABLE_NAME: props.answersTable.tableName,
      CONNECTIONS_TABLE_NAME: props.connectionsTable.tableName,
      JWT_SECRET: 'change-this-in-production', // TODO: Use Secrets Manager
    };

    // Authentication Handler
    this.authHandler = new lambda.Function(this, 'AuthHandler', {
      functionName: `${this.stackName}-Auth`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'login.loginHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/handlers/auth')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.usersTable.grantReadWriteData(this.authHandler);

    // Registration Handler
    this.registrationHandler = new lambda.Function(this, 'RegistrationHandler', {
      functionName: `${this.stackName}-Registration`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'register.registerHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/handlers/players')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.usersTable.grantReadWriteData(this.registrationHandler);

    // Get Player Handler
    this.getPlayerHandler = new lambda.Function(this, 'GetPlayerHandler', {
      functionName: `${this.stackName}-GetPlayer`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'get-player.getPlayerHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/handlers/players')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.usersTable.grantReadData(this.getPlayerHandler);

    // Create Question Handler
    this.createQuestionHandler = new lambda.Function(this, 'CreateQuestionHandler', {
      functionName: `${this.stackName}-CreateQuestion`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'create-question.createQuestionHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/handlers/questions')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.questionsTable.grantReadWriteData(this.createQuestionHandler);
    props.usersTable.grantReadData(this.createQuestionHandler);

    // Update Question Handler
    this.updateQuestionHandler = new lambda.Function(this, 'UpdateQuestionHandler', {
      functionName: `${this.stackName}-UpdateQuestion`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'update-question.updateQuestionHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/handlers/questions')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.questionsTable.grantReadWriteData(this.updateQuestionHandler);
    props.gamesTable.grantReadData(this.updateQuestionHandler);
    props.usersTable.grantReadData(this.updateQuestionHandler);

    // Delete Question Handler
    this.deleteQuestionHandler = new lambda.Function(this, 'DeleteQuestionHandler', {
      functionName: `${this.stackName}-DeleteQuestion`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'delete-question.deleteQuestionHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/handlers/questions')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.questionsTable.grantReadWriteData(this.deleteQuestionHandler);
    props.gamesTable.grantReadData(this.deleteQuestionHandler);
    props.usersTable.grantReadData(this.deleteQuestionHandler);

    // Get Question Handler
    this.getQuestionHandler = new lambda.Function(this, 'GetQuestionHandler', {
      functionName: `${this.stackName}-GetQuestion`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'get-question.getQuestionHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/handlers/questions')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.questionsTable.grantReadData(this.getQuestionHandler);
    props.usersTable.grantReadData(this.getQuestionHandler);

    // List Questions Handler
    this.listQuestionsHandler = new lambda.Function(this, 'ListQuestionsHandler', {
      functionName: `${this.stackName}-ListQuestions`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'list-questions.listQuestionsHandler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/handlers/questions')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.questionsTable.grantReadData(this.listQuestionsHandler);
    props.usersTable.grantReadData(this.listQuestionsHandler);

    // Game Controller Handler
    this.gameControllerHandler = new lambda.Function(this, 'GameControllerHandler', {
      functionName: `${this.stackName}-GameController`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/game-controller')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(30),
      memorySize: 512,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.gamesTable.grantReadWriteData(this.gameControllerHandler);
    props.questionsTable.grantReadData(this.gameControllerHandler);
    props.answersTable.grantReadWriteData(this.gameControllerHandler);
    props.connectionsTable.grantReadData(this.gameControllerHandler);

    // WebSocket Connect Handler
    this.wsConnectHandler = new lambda.Function(this, 'WsConnectHandler', {
      functionName: `${this.stackName}-WsConnect`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'connect.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/handlers/websocket')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.connectionsTable.grantReadWriteData(this.wsConnectHandler);

    // WebSocket Disconnect Handler
    this.wsDisconnectHandler = new lambda.Function(this, 'WsDisconnectHandler', {
      functionName: `${this.stackName}-WsDisconnect`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'disconnect.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/handlers/websocket')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.connectionsTable.grantReadWriteData(this.wsDisconnectHandler);

    // WebSocket Message Handler
    this.wsMessageHandler = new lambda.Function(this, 'WsMessageHandler', {
      functionName: `${this.stackName}-WsMessage`,
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'message.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../backend/dist/handlers/websocket')),
      environment: commonEnvironment,
      timeout: cdk.Duration.seconds(30),
      memorySize: 512,
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    props.connectionsTable.grantReadWriteData(this.wsMessageHandler);
    props.gamesTable.grantReadWriteData(this.wsMessageHandler);
    props.answersTable.grantReadWriteData(this.wsMessageHandler);
  }
}
