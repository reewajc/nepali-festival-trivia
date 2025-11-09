# Festival Trivia App - Deployment Guide

## Overview

This document describes the CDK deployment pipeline and infrastructure setup for the Festival Trivia App.

## Infrastructure Stacks

The application is deployed using AWS CDK with the following stacks:

1. **DatabaseStack** - DynamoDB tables for data persistence
2. **LambdaStack** - Lambda functions for backend logic
3. **ApiStack** - API Gateway (REST + WebSocket) for client communication
4. **FrontendStack** - S3 + CloudFront for static hosting
5. **MonitoringStack** - CloudWatch dashboards, metrics, and alarms
6. **PipelineStack** - CI/CD pipeline (production only)

## Prerequisites

### Required Tools

- Node.js 18.x or later
- AWS CLI configured with appropriate credentials
- AWS CDK CLI: `npm install -g aws-cdk`

### AWS Account Setup

1. **GitHub Token** (for CI/CD pipeline):
   ```bash
   aws secretsmanager create-secret \
     --name github-token \
     --secret-string "your-github-personal-access-token"
   ```

2. **SSL/TLS Certificate** (optional, for custom domain):
   - Create a certificate in AWS Certificate Manager (ACM)
   - Must be in `us-east-1` region for CloudFront
   - Update `certificateArn` in `cdk.json`

3. **Route53 Hosted Zone** (optional, for custom domain):
   - Create a hosted zone for your domain
   - Update `hostedZoneId` and `hostedZoneName` in `cdk.json`

## Configuration

Edit `packages/infrastructure/cdk.json` to configure environments:

```json
{
  "environments": {
    "dev": {
      "account": "123456789012",
      "region": "us-east-1",
      "domainName": "dev.trivia.example.com",
      "certificateArn": "arn:aws:acm:us-east-1:...",
      "hostedZoneId": "Z1234567890ABC",
      "hostedZoneName": "trivia.example.com",
      "alarmEmail": "dev-alerts@example.com"
    }
  }
}
```

### Configuration Options

- `account` - AWS account ID
- `region` - AWS region for deployment
- `domainName` - Custom domain name (optional)
- `certificateArn` - ACM certificate ARN (optional, required for custom domain)
- `hostedZoneId` - Route53 hosted zone ID (optional, required for custom domain)
- `hostedZoneName` - Route53 hosted zone name (optional)
- `alarmEmail` - Email address for CloudWatch alarms
- `githubOwner` - GitHub username (production only)
- `githubRepo` - GitHub repository name (production only)
- `githubBranch` - GitHub branch to deploy from (production only)
- `notificationEmail` - Email for pipeline notifications (production only)

## Deployment

### Bootstrap CDK (First Time Only)

```bash
cd packages/infrastructure
npx cdk bootstrap aws://ACCOUNT-ID/REGION
```

### Deploy to Development

```bash
cd packages/infrastructure
npm run build
npx cdk deploy --all --context environment=dev
```

### Deploy to Staging

```bash
npx cdk deploy --all --context environment=staging
```

### Deploy to Production

```bash
npx cdk deploy --all --context environment=prod
```

## CI/CD Pipeline

The production environment includes an automated CI/CD pipeline with the following stages:

1. **Source** - Pulls code from GitHub on push to main branch
2. **Build** - Runs linting, builds backend, frontend, and infrastructure
3. **Deploy Dev** - Automatically deploys to development environment
4. **Deploy Staging** - Automatically deploys to staging environment
5. **Manual Approval** - Requires manual approval before production
6. **Deploy Production** - Deploys to production after approval

### Pipeline Notifications

The pipeline sends notifications to the configured email address for:
- Pipeline execution failures
- Pipeline execution successes
- Manual approval requests

## Monitoring and Alarms

The MonitoringStack creates:

### CloudWatch Dashboard

Access the dashboard at:
```
https://console.aws.amazon.com/cloudwatch/home?region=REGION#dashboards:name=FestivalTrivia-ENV-Monitoring-Dashboard
```

The dashboard includes:
- Lambda function invocations, errors, and duration
- API Gateway request counts, errors, and latency
- WebSocket connection counts and message throughput
- DynamoDB read/write capacity and throttles

### CloudWatch Alarms

Alarms are configured for:

**Lambda Functions:**
- Error rate > 5 errors in 5 minutes
- Duration approaching timeout (80% of timeout)
- Function throttling

**API Gateway:**
- 5XX error rate > 5 errors in 5 minutes
- Average latency > 2 seconds

**DynamoDB:**
- Read/write throttling events

**Billing (Production Only):**
- 50% of expected free tier limit ($5)
- 75% of expected free tier limit ($7.50)
- 90% of expected free tier limit ($9)

All alarms send notifications to the configured alarm email address.

## Frontend Deployment

The frontend is automatically deployed to S3 and served via CloudFront with:

- **Origin Access Control** - Secure S3 access
- **SSL/TLS** - HTTPS only (custom domain or CloudFront domain)
- **Cache Policies**:
  - HTML files: 5 minutes default, 1 hour max
  - Static assets (JS, CSS, images): 30 days default, 365 days max
- **Compression** - Gzip and Brotli enabled
- **SPA Support** - 404/403 errors redirect to index.html

### CloudFront Cache Invalidation

After deploying frontend changes:

```bash
aws cloudfront create-invalidation \
  --distribution-id DISTRIBUTION_ID \
  --paths "/*"
```

## Environment Variables

After deployment, update frontend environment variables:

1. Get API endpoints from CDK outputs:
   ```bash
   npx cdk deploy --all --context environment=dev --outputs-file outputs.json
   ```

2. Create `.env` file in `packages/frontend`:
   ```
   VITE_API_URL=https://api-id.execute-api.region.amazonaws.com/api
   VITE_WS_URL=wss://ws-id.execute-api.region.amazonaws.com/ws
   ```

## Cleanup

To delete all resources:

```bash
npx cdk destroy --all --context environment=dev
```

**Warning:** This will delete all data in DynamoDB tables (except those with `RETAIN` removal policy).

## Troubleshooting

### CDK Bootstrap Issues

If you see "CDK bootstrap required" errors:
```bash
npx cdk bootstrap aws://ACCOUNT-ID/REGION
```

### Lambda Deployment Errors

Ensure backend is built before deploying:
```bash
npm run build --workspace=packages/backend
```

### CloudFront Distribution Not Updating

CloudFront distributions can take 15-20 minutes to deploy. Check status:
```bash
aws cloudfront get-distribution --id DISTRIBUTION_ID
```

### Monitoring Stack Deployment Fails

Ensure all other stacks are deployed first:
```bash
npx cdk deploy FestivalTrivia-ENV-Database FestivalTrivia-ENV-Lambda FestivalTrivia-ENV-Api
npx cdk deploy FestivalTrivia-ENV-Monitoring
```

## Cost Optimization

The infrastructure is designed to stay within AWS Free Tier limits:

- **Lambda**: 1M requests/month, 400,000 GB-seconds
- **API Gateway**: 1M API calls/month (12 months)
- **DynamoDB**: 25 GB storage, 25 RCU/WCU
- **S3**: 5 GB storage, 20,000 GET requests
- **CloudFront**: 50 GB data transfer out
- **CloudWatch**: 10 custom metrics, 10 alarms

Monitor usage via:
- CloudWatch billing alarms (configured automatically)
- AWS Cost Explorer
- AWS Budgets

## Support

For issues or questions:
1. Check CloudWatch Logs for Lambda errors
2. Review CloudWatch Dashboard for metrics
3. Check alarm notifications for system issues
4. Review CDK deployment logs
