# Setup Instructions

## Initial Setup

After cloning the repository, follow these steps to set up the project:

### 1. Install Dependencies

Install all workspace dependencies from the root:

```bash
npm install
```

This will install dependencies for all three workspaces (frontend, backend, infrastructure).

### 2. Configure AWS Account

Update the AWS account IDs in `packages/infrastructure/cdk.json`:

```json
"environments": {
  "dev": {
    "account": "YOUR_AWS_ACCOUNT_ID",
    "region": "us-east-1",
    "domainName": "dev.trivia.example.com"
  },
  ...
}
```

### 3. Bootstrap CDK (First Time Only)

Bootstrap the CDK environment for your AWS account:

```bash
cd packages/infrastructure
npx cdk bootstrap --context environment=dev
```

### 4. Build Backend Functions

Before deploying, build the backend Lambda functions:

```bash
npm run backend
```

Note: The Lambda functions need to be implemented first. The infrastructure is ready, but the actual handler code needs to be written in `packages/backend/src/`.

### 5. Deploy Infrastructure

Deploy all CDK stacks to the dev environment:

```bash
cd packages/infrastructure
npx cdk deploy --all --context environment=dev
```

### 6. Configure Frontend

After deployment, update the frontend environment variables with the API endpoints from the CDK outputs.

## Verification

To verify the setup is correct, run:

```bash
# Check TypeScript compilation
npm run build --workspace=packages/infrastructure

# List CDK stacks
cd packages/infrastructure
npx cdk list --context environment=dev
```

Expected stacks:
- FestivalTrivia-dev-Database
- FestivalTrivia-dev-Lambda
- FestivalTrivia-dev-Api
- FestivalTrivia-dev-Frontend

## Next Steps

1. Implement Lambda function handlers in `packages/backend/src/`
2. Build React components in `packages/frontend/src/`
3. Test locally before deploying
4. Deploy to dev environment for testing
5. Promote to staging and production when ready
