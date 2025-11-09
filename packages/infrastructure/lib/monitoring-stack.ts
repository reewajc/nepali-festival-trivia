import * as cdk from 'aws-cdk-lib';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as cloudwatch_actions from 'aws-cdk-lib/aws-cloudwatch-actions';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as apigatewayv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';

interface MonitoringStackProps extends cdk.StackProps {
  // Lambda functions
  lambdaFunctions: lambda.Function[];
  
  // API Gateway
  restApiId?: string;
  restApiName?: string;
  wsApiId?: string;
  wsApiName?: string;
  
  // DynamoDB tables
  tables: dynamodb.Table[];
  
  // Notification email
  alarmEmail?: string;
  
  // Environment
  environment: string;
}

export class MonitoringStack extends cdk.Stack {
  public readonly alarmTopic: sns.Topic;

  constructor(scope: Construct, id: string, props: MonitoringStackProps) {
    super(scope, id, props);

    // SNS Topic for alarms
    this.alarmTopic = new sns.Topic(this, 'AlarmTopic', {
      topicName: `${this.stackName}-Alarms`,
      displayName: 'Festival Trivia App Alarms',
    });

    if (props.alarmEmail) {
      this.alarmTopic.addSubscription(
        new subscriptions.EmailSubscription(props.alarmEmail)
      );
    }

    // CloudWatch Dashboard
    const dashboard = new cloudwatch.Dashboard(this, 'Dashboard', {
      dashboardName: `${this.stackName}-Dashboard`,
    });

    // Lambda Function Monitoring
    this.setupLambdaMonitoring(props.lambdaFunctions, dashboard);

    // API Gateway Monitoring
    if (props.restApiId && props.restApiName) {
      this.setupRestApiMonitoring(props.restApiId, props.restApiName, dashboard);
    }

    if (props.wsApiId && props.wsApiName) {
      this.setupWebSocketApiMonitoring(props.wsApiId, props.wsApiName, dashboard);
    }

    // DynamoDB Monitoring
    this.setupDynamoDbMonitoring(props.tables, dashboard);

    // Billing Alarms (Free Tier)
    this.setupBillingAlarms(props.environment);

    // Outputs
    new cdk.CfnOutput(this, 'AlarmTopicArn', {
      value: this.alarmTopic.topicArn,
      description: 'SNS Topic ARN for alarms',
    });

    new cdk.CfnOutput(this, 'DashboardUrl', {
      value: `https://console.aws.amazon.com/cloudwatch/home?region=${this.region}#dashboards:name=${dashboard.dashboardName}`,
      description: 'CloudWatch Dashboard URL',
    });
  }

  private setupLambdaMonitoring(
    functions: lambda.Function[],
    dashboard: cloudwatch.Dashboard
  ): void {
    const lambdaWidgets: cloudwatch.IWidget[] = [];

    functions.forEach((fn) => {
      // Error rate alarm
      const errorMetric = fn.metricErrors({
        statistic: 'Sum',
        period: cdk.Duration.minutes(5),
      });

      const errorAlarm = new cloudwatch.Alarm(this, `${fn.node.id}ErrorAlarm`, {
        alarmName: `${this.stackName}-${fn.functionName}-Errors`,
        metric: errorMetric,
        threshold: 5,
        evaluationPeriods: 2,
        datapointsToAlarm: 2,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        alarmDescription: `Error rate is too high for ${fn.functionName}`,
      });

      errorAlarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));

      // Duration alarm (timeout warning)
      const durationMetric = fn.metricDuration({
        statistic: 'Average',
        period: cdk.Duration.minutes(5),
      });

      const durationAlarm = new cloudwatch.Alarm(this, `${fn.node.id}DurationAlarm`, {
        alarmName: `${this.stackName}-${fn.functionName}-Duration`,
        metric: durationMetric,
        threshold: fn.timeout ? fn.timeout.toMilliseconds() * 0.8 : 8000,
        evaluationPeriods: 2,
        datapointsToAlarm: 2,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        alarmDescription: `Duration is approaching timeout for ${fn.functionName}`,
      });

      durationAlarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));

      // Throttle alarm
      const throttleMetric = fn.metricThrottles({
        statistic: 'Sum',
        period: cdk.Duration.minutes(5),
      });

      const throttleAlarm = new cloudwatch.Alarm(this, `${fn.node.id}ThrottleAlarm`, {
        alarmName: `${this.stackName}-${fn.functionName}-Throttles`,
        metric: throttleMetric,
        threshold: 1,
        evaluationPeriods: 1,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
        comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
        alarmDescription: `Function is being throttled: ${fn.functionName}`,
      });

      throttleAlarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));

      // Add widgets to dashboard
      lambdaWidgets.push(
        new cloudwatch.GraphWidget({
          title: `${fn.functionName} - Invocations & Errors`,
          left: [fn.metricInvocations(), fn.metricErrors()],
          width: 12,
          height: 6,
        })
      );

      lambdaWidgets.push(
        new cloudwatch.GraphWidget({
          title: `${fn.functionName} - Duration`,
          left: [fn.metricDuration()],
          width: 12,
          height: 6,
        })
      );
    });

    // Add Lambda widgets to dashboard
    if (lambdaWidgets.length > 0) {
      dashboard.addWidgets(...lambdaWidgets);
    }
  }

  private setupRestApiMonitoring(
    apiId: string,
    apiName: string,
    dashboard: cloudwatch.Dashboard
  ): void {
    // API Gateway metrics
    const apiMetricOptions = {
      dimensions: {
        ApiName: apiName,
      },
      period: cdk.Duration.minutes(5),
    };

    const countMetric = new cloudwatch.Metric({
      namespace: 'AWS/ApiGateway',
      metricName: 'Count',
      statistic: 'Sum',
      ...apiMetricOptions,
    });

    const latencyMetric = new cloudwatch.Metric({
      namespace: 'AWS/ApiGateway',
      metricName: 'Latency',
      statistic: 'Average',
      ...apiMetricOptions,
    });

    const error4xxMetric = new cloudwatch.Metric({
      namespace: 'AWS/ApiGateway',
      metricName: '4XXError',
      statistic: 'Sum',
      ...apiMetricOptions,
    });

    const error5xxMetric = new cloudwatch.Metric({
      namespace: 'AWS/ApiGateway',
      metricName: '5XXError',
      statistic: 'Sum',
      ...apiMetricOptions,
    });

    // 5XX Error alarm
    const api5xxAlarm = new cloudwatch.Alarm(this, 'RestApi5xxAlarm', {
      alarmName: `${this.stackName}-RestApi-5xxErrors`,
      metric: error5xxMetric,
      threshold: 5,
      evaluationPeriods: 2,
      datapointsToAlarm: 2,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      alarmDescription: 'REST API 5XX error rate is too high',
    });

    api5xxAlarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));

    // Latency alarm
    const apiLatencyAlarm = new cloudwatch.Alarm(this, 'RestApiLatencyAlarm', {
      alarmName: `${this.stackName}-RestApi-Latency`,
      metric: latencyMetric,
      threshold: 2000,
      evaluationPeriods: 3,
      datapointsToAlarm: 2,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      alarmDescription: 'REST API latency is too high',
    });

    apiLatencyAlarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));

    // Add widgets to dashboard
    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'REST API - Requests',
        left: [countMetric],
        width: 12,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'REST API - Errors',
        left: [error4xxMetric, error5xxMetric],
        width: 12,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'REST API - Latency',
        left: [latencyMetric],
        width: 24,
        height: 6,
      })
    );
  }

  private setupWebSocketApiMonitoring(
    apiId: string,
    apiName: string,
    dashboard: cloudwatch.Dashboard
  ): void {
    // WebSocket API metrics
    const wsMetricOptions = {
      dimensions: {
        ApiId: apiId,
      },
      period: cdk.Duration.minutes(5),
    };

    const connectCountMetric = new cloudwatch.Metric({
      namespace: 'AWS/ApiGateway',
      metricName: 'ConnectCount',
      statistic: 'Sum',
      ...wsMetricOptions,
    });

    const messageCountMetric = new cloudwatch.Metric({
      namespace: 'AWS/ApiGateway',
      metricName: 'MessageCount',
      statistic: 'Sum',
      ...wsMetricOptions,
    });

    const integrationLatencyMetric = new cloudwatch.Metric({
      namespace: 'AWS/ApiGateway',
      metricName: 'IntegrationLatency',
      statistic: 'Average',
      ...wsMetricOptions,
    });

    // Add widgets to dashboard
    dashboard.addWidgets(
      new cloudwatch.GraphWidget({
        title: 'WebSocket API - Connections',
        left: [connectCountMetric],
        width: 12,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'WebSocket API - Messages',
        left: [messageCountMetric],
        width: 12,
        height: 6,
      }),
      new cloudwatch.GraphWidget({
        title: 'WebSocket API - Integration Latency',
        left: [integrationLatencyMetric],
        width: 24,
        height: 6,
      })
    );
  }

  private setupDynamoDbMonitoring(
    tables: dynamodb.Table[],
    dashboard: cloudwatch.Dashboard
  ): void {
    const dynamoWidgets: cloudwatch.IWidget[] = [];

    tables.forEach((table) => {
      // Read throttle events
      const readThrottleMetric = table.metricUserErrors({
        statistic: 'Sum',
        period: cdk.Duration.minutes(5),
      });

      const readThrottleAlarm = new cloudwatch.Alarm(
        this,
        `${table.node.id}ReadThrottleAlarm`,
        {
          alarmName: `${this.stackName}-${table.tableName}-ReadThrottle`,
          metric: readThrottleMetric,
          threshold: 5,
          evaluationPeriods: 2,
          datapointsToAlarm: 2,
          treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
          comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
          alarmDescription: `DynamoDB table ${table.tableName} is experiencing throttling`,
        }
      );

      readThrottleAlarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));

      // Add widgets
      dynamoWidgets.push(
        new cloudwatch.GraphWidget({
          title: `${table.tableName} - Read/Write Capacity`,
          left: [
            table.metricConsumedReadCapacityUnits(),
            table.metricConsumedWriteCapacityUnits(),
          ],
          width: 12,
          height: 6,
        })
      );

      dynamoWidgets.push(
        new cloudwatch.GraphWidget({
          title: `${table.tableName} - Throttles & Errors`,
          left: [table.metricUserErrors(), table.metricSystemErrorsForOperations()],
          width: 12,
          height: 6,
        })
      );
    });

    if (dynamoWidgets.length > 0) {
      dashboard.addWidgets(...dynamoWidgets);
    }
  }

  private setupBillingAlarms(environment: string): void {
    // Only set up billing alarms for production
    if (environment !== 'prod') {
      return;
    }

    // Free tier limits (monthly)
    const freeTierLimits = {
      lambda: 1000000, // 1M requests
      apiGateway: 1000000, // 1M requests
      dynamodb: 25, // 25 GB storage
    };

    // Billing metric (must be in us-east-1)
    const billingMetric = new cloudwatch.Metric({
      namespace: 'AWS/Billing',
      metricName: 'EstimatedCharges',
      dimensionsMap: {
        Currency: 'USD',
      },
      statistic: 'Maximum',
      period: cdk.Duration.hours(6),
    });

    // 50% of free tier
    const billing50Alarm = new cloudwatch.Alarm(this, 'Billing50Alarm', {
      alarmName: `${this.stackName}-Billing-50Percent`,
      metric: billingMetric,
      threshold: 5,
      evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      alarmDescription: 'AWS charges have reached 50% of expected free tier limit ($5)',
    });

    billing50Alarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));

    // 75% of free tier
    const billing75Alarm = new cloudwatch.Alarm(this, 'Billing75Alarm', {
      alarmName: `${this.stackName}-Billing-75Percent`,
      metric: billingMetric,
      threshold: 7.5,
      evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      alarmDescription: 'AWS charges have reached 75% of expected free tier limit ($7.50)',
    });

    billing75Alarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));

    // 90% of free tier
    const billing90Alarm = new cloudwatch.Alarm(this, 'Billing90Alarm', {
      alarmName: `${this.stackName}-Billing-90Percent`,
      metric: billingMetric,
      threshold: 9,
      evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_THRESHOLD,
      alarmDescription: 'AWS charges have reached 90% of expected free tier limit ($9)',
    });

    billing90Alarm.addAlarmAction(new cloudwatch_actions.SnsAction(this.alarmTopic));
  }
}
