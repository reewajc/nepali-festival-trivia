import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as apigatewayv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { WebSocketLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';

interface ApiStackProps extends cdk.StackProps {
  authHandler: lambda.Function;
  registrationHandler: lambda.Function;
  getPlayerHandler: lambda.Function;
  createQuestionHandler: lambda.Function;
  updateQuestionHandler: lambda.Function;
  deleteQuestionHandler: lambda.Function;
  getQuestionHandler: lambda.Function;
  listQuestionsHandler: lambda.Function;
  wsConnectHandler: lambda.Function;
  wsDisconnectHandler: lambda.Function;
  wsMessageHandler: lambda.Function;
  connectionsTable: dynamodb.Table;
}

export class ApiStack extends cdk.Stack {
  public readonly restApiUrl: string;
  public readonly wsApiUrl: string;
  public readonly restApiId: string;
  public readonly restApiName: string;
  public readonly wsApiId: string;
  public readonly wsApiName: string;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    // REST API Gateway
    const restApi = new apigateway.RestApi(this, 'RestApi', {
      restApiName: `${this.stackName}-RestApi`,
      description: 'REST API for Festival Trivia App',
      deployOptions: {
        stageName: 'api',
        throttlingRateLimit: 100,
        throttlingBurstLimit: 200,
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: true,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    // Auth routes
    const authResource = restApi.root.addResource('auth');
    authResource.addResource('login').addMethod(
      'POST',
      new apigateway.LambdaIntegration(props.authHandler)
    );

    // Player routes
    const playersResource = restApi.root.addResource('players');
    playersResource.addResource('register').addMethod(
      'POST',
      new apigateway.LambdaIntegration(props.registrationHandler)
    );
    playersResource.addResource('{id}').addMethod(
      'GET',
      new apigateway.LambdaIntegration(props.getPlayerHandler)
    );

    // Question routes (admin)
    const questionsResource = restApi.root.addResource('questions');
    questionsResource.addMethod(
      'POST',
      new apigateway.LambdaIntegration(props.createQuestionHandler)
    );
    questionsResource.addMethod(
      'GET',
      new apigateway.LambdaIntegration(props.listQuestionsHandler)
    );
    const questionResource = questionsResource.addResource('{id}');
    questionResource.addMethod(
      'GET',
      new apigateway.LambdaIntegration(props.getQuestionHandler)
    );
    questionResource.addMethod(
      'PUT',
      new apigateway.LambdaIntegration(props.updateQuestionHandler)
    );
    questionResource.addMethod(
      'DELETE',
      new apigateway.LambdaIntegration(props.deleteQuestionHandler)
    );

    this.restApiUrl = restApi.url;
    this.restApiId = restApi.restApiId;
    this.restApiName = restApi.restApiName;

    // WebSocket API Gateway
    const wsApi = new apigatewayv2.WebSocketApi(this, 'WebSocketApi', {
      apiName: `${this.stackName}-WebSocketApi`,
      description: 'WebSocket API for Festival Trivia App',
      connectRouteOptions: {
        integration: new WebSocketLambdaIntegration('ConnectIntegration', props.wsConnectHandler),
      },
      disconnectRouteOptions: {
        integration: new WebSocketLambdaIntegration(
          'DisconnectIntegration',
          props.wsDisconnectHandler
        ),
      },
      defaultRouteOptions: {
        integration: new WebSocketLambdaIntegration('DefaultIntegration', props.wsMessageHandler),
      },
    });

    const wsStage = new apigatewayv2.WebSocketStage(this, 'WebSocketStage', {
      webSocketApi: wsApi,
      stageName: 'ws',
      autoDeploy: true,
    });

    this.wsApiUrl = wsStage.url;
    this.wsApiId = wsApi.apiId;
    this.wsApiName = `${this.stackName}-WebSocketApi`;

    // Grant WebSocket message handler permission to post to connections
    props.wsMessageHandler.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ['execute-api:ManageConnections'],
        resources: [
          `arn:aws:execute-api:${this.region}:${this.account}:${wsApi.apiId}/${wsStage.stageName}/POST/@connections/*`,
        ],
      })
    );

    // Add WebSocket API endpoint to Lambda environment
    props.wsMessageHandler.addEnvironment('WS_API_ENDPOINT', wsStage.callbackUrl);

    // Outputs
    new cdk.CfnOutput(this, 'RestApiUrl', {
      value: this.restApiUrl,
      description: 'REST API Gateway URL',
    });

    new cdk.CfnOutput(this, 'WebSocketApiUrl', {
      value: this.wsApiUrl,
      description: 'WebSocket API Gateway URL',
    });
  }
}
