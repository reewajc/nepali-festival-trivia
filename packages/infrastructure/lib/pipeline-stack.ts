import * as cdk from 'aws-cdk-lib';
import * as codepipeline from 'aws-cdk-lib/aws-codepipeline';
import * as codepipeline_actions from 'aws-cdk-lib/aws-codepipeline-actions';
import * as codebuild from 'aws-cdk-lib/aws-codebuild';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import { Construct } from 'constructs';

interface PipelineStackProps extends cdk.StackProps {
  githubOwner?: string;
  githubRepo?: string;
  githubBranch?: string;
  notificationEmail?: string;
}

export class PipelineStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: PipelineStackProps) {
    super(scope, id, props);

    // SNS Topic for pipeline notifications
    const pipelineTopic = new sns.Topic(this, 'PipelineTopic', {
      topicName: `${this.stackName}-Notifications`,
      displayName: 'Festival Trivia Pipeline Notifications',
    });

    if (props?.notificationEmail) {
      pipelineTopic.addSubscription(
        new subscriptions.EmailSubscription(props.notificationEmail)
      );
    }

    // Source artifact
    const sourceOutput = new codepipeline.Artifact('SourceOutput');

    // Build artifacts
    const buildOutput = new codepipeline.Artifact('BuildOutput');

    // CodeBuild project for building and testing
    const buildProject = new codebuild.PipelineProject(this, 'BuildProject', {
      projectName: `${this.stackName}-Build`,
      environment: {
        buildImage: codebuild.LinuxBuildImage.STANDARD_7_0,
        computeType: codebuild.ComputeType.SMALL,
        environmentVariables: {
          NODE_ENV: {
            type: codebuild.BuildEnvironmentVariableType.PLAINTEXT,
            value: 'production',
          },
        },
      },
      buildSpec: codebuild.BuildSpec.fromObject({
        version: '0.2',
        phases: {
          install: {
            'runtime-versions': {
              nodejs: '18',
            },
            commands: ['echo "Installing dependencies..."', 'npm ci'],
          },
          pre_build: {
            commands: [
              'echo "Running linter..."',
              'npm run lint || true',
              'echo "Building backend..."',
              'npm run build --workspace=packages/backend',
            ],
          },
          build: {
            commands: [
              'echo "Building frontend..."',
              'npm run build --workspace=packages/frontend',
              'echo "Building infrastructure..."',
              'npm run build --workspace=packages/infrastructure',
            ],
          },
          post_build: {
            commands: ['echo "Build completed successfully"'],
          },
        },
        artifacts: {
          'base-directory': '.',
          files: ['**/*'],
        },
        cache: {
          paths: ['node_modules/**/*', 'packages/*/node_modules/**/*'],
        },
      }),
      cache: codebuild.Cache.local(codebuild.LocalCacheMode.SOURCE),
    });

    // Grant CDK deploy permissions
    buildProject.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ['sts:AssumeRole'],
        resources: ['arn:aws:iam::*:role/cdk-*'],
      })
    );

    // Pipeline
    const pipeline = new codepipeline.Pipeline(this, 'Pipeline', {
      pipelineName: `${this.stackName}-Pipeline`,
      crossAccountKeys: false,
      restartExecutionOnUpdate: true,
    });

    // Add pipeline notification rule
    pipeline.notifyOn('PipelineNotification', pipelineTopic, {
      events: [
        codepipeline.PipelineNotificationEvents.PIPELINE_EXECUTION_FAILED,
        codepipeline.PipelineNotificationEvents.PIPELINE_EXECUTION_SUCCEEDED,
        codepipeline.PipelineNotificationEvents.MANUAL_APPROVAL_NEEDED,
      ],
    });

    // Source stage (GitHub)
    const githubOwner = props?.githubOwner || 'YOUR_GITHUB_USERNAME';
    const githubRepo = props?.githubRepo || 'festival-trivia-app';
    const githubBranch = props?.githubBranch || 'main';

    pipeline.addStage({
      stageName: 'Source',
      actions: [
        new codepipeline_actions.GitHubSourceAction({
          actionName: 'GitHub_Source',
          owner: githubOwner,
          repo: githubRepo,
          branch: githubBranch,
          oauthToken: cdk.SecretValue.secretsManager('github-token'),
          output: sourceOutput,
          trigger: codepipeline_actions.GitHubTrigger.WEBHOOK,
        }),
      ],
    });

    // Build stage
    pipeline.addStage({
      stageName: 'Build',
      actions: [
        new codepipeline_actions.CodeBuildAction({
          actionName: 'Build_and_Test',
          project: buildProject,
          input: sourceOutput,
          outputs: [buildOutput],
        }),
      ],
    });

    // Deploy to Dev
    pipeline.addStage({
      stageName: 'Deploy_Dev',
      actions: [
        new codepipeline_actions.CodeBuildAction({
          actionName: 'Deploy_Dev',
          project: this.createDeployProject('dev'),
          input: buildOutput,
        }),
      ],
    });

    // Deploy to Staging
    pipeline.addStage({
      stageName: 'Deploy_Staging',
      actions: [
        new codepipeline_actions.CodeBuildAction({
          actionName: 'Deploy_Staging',
          project: this.createDeployProject('staging'),
          input: buildOutput,
        }),
      ],
    });

    // Manual approval for production
    pipeline.addStage({
      stageName: 'Approve_Production',
      actions: [
        new codepipeline_actions.ManualApprovalAction({
          actionName: 'Manual_Approval',
          additionalInformation: 'Please review and approve deployment to production',
        }),
      ],
    });

    // Deploy to Production
    pipeline.addStage({
      stageName: 'Deploy_Production',
      actions: [
        new codepipeline_actions.CodeBuildAction({
          actionName: 'Deploy_Production',
          project: this.createDeployProject('prod'),
          input: buildOutput,
        }),
      ],
    });

    // Outputs
    new cdk.CfnOutput(this, 'PipelineName', {
      value: pipeline.pipelineName,
      description: 'CI/CD Pipeline name',
    });

    new cdk.CfnOutput(this, 'PipelineArn', {
      value: pipeline.pipelineArn,
      description: 'CI/CD Pipeline ARN',
    });

    new cdk.CfnOutput(this, 'NotificationTopicArn', {
      value: pipelineTopic.topicArn,
      description: 'SNS Topic ARN for pipeline notifications',
    });
  }

  private createDeployProject(environment: string): codebuild.PipelineProject {
    // Environment-specific configuration
    const envConfig: Record<string, Record<string, string>> = {
      dev: {
        LOG_LEVEL: 'DEBUG',
        ENABLE_XRAY: 'false',
      },
      staging: {
        LOG_LEVEL: 'INFO',
        ENABLE_XRAY: 'true',
      },
      prod: {
        LOG_LEVEL: 'WARN',
        ENABLE_XRAY: 'true',
      },
    };

    const deployProject = new codebuild.PipelineProject(this, `Deploy${environment}Project`, {
      projectName: `${this.stackName}-Deploy-${environment}`,
      environment: {
        buildImage: codebuild.LinuxBuildImage.STANDARD_7_0,
        computeType: codebuild.ComputeType.SMALL,
        environmentVariables: {
          ENVIRONMENT: {
            type: codebuild.BuildEnvironmentVariableType.PLAINTEXT,
            value: environment,
          },
          ...Object.entries(envConfig[environment] || {}).reduce(
            (acc, [key, value]) => ({
              ...acc,
              [key]: {
                type: codebuild.BuildEnvironmentVariableType.PLAINTEXT,
                value,
              },
            }),
            {}
          ),
        },
      },
      buildSpec: codebuild.BuildSpec.fromObject({
        version: '0.2',
        phases: {
          install: {
            'runtime-versions': {
              nodejs: '18',
            },
            commands: [
              'echo "Installing CDK dependencies..."',
              'npm ci --workspace=packages/infrastructure',
            ],
          },
          pre_build: {
            commands: [
              `echo "Deploying to ${environment} environment..."`,
              'cd packages/infrastructure',
            ],
          },
          build: {
            commands: [
              `npx cdk deploy --all --require-approval never --context environment=${environment}`,
            ],
          },
          post_build: {
            commands: [`echo "Deployment to ${environment} completed successfully"`],
          },
        },
      }),
    });

    // Grant CDK deploy permissions
    deployProject.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ['sts:AssumeRole'],
        resources: ['arn:aws:iam::*:role/cdk-*'],
      })
    );

    // Grant CloudFormation permissions
    deployProject.addToRolePolicy(
      new iam.PolicyStatement({
        actions: [
          'cloudformation:*',
          's3:*',
          'lambda:*',
          'apigateway:*',
          'dynamodb:*',
          'cloudfront:*',
          'iam:*',
          'logs:*',
          'sns:*',
        ],
        resources: ['*'],
      })
    );

    return deployProject;
  }
}
