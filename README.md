# Festival Trivia App

A real-time multiplayer trivia game system built with React, AWS Lambda, DynamoDB, and WebSocket API Gateway.

## Project Structure

This is a monorepo containing three workspaces:

```
festival-trivia-app/
├── packages/
│   ├── frontend/          # React + Tailwind CSS player and admin interfaces
│   ├── backend/           # Lambda function handlers
│   └── infrastructure/    # AWS CDK infrastructure as code
├── package.json           # Root package with workspace configuration
├── tsconfig.json          # Shared TypeScript configuration
├── .eslintrc.json         # Shared ESLint configuration
└── .prettierrc.json       # Shared Prettier configuration
```

## Getting Started

### Prerequisites

- Node.js 18.x or later
- npm 9.x or later
- AWS CLI configured with appropriate credentials
- AWS CDK CLI (`npm install -g aws-cdk`)

### Installation

Install dependencies for all workspaces:

```bash
npm install
```

### Development

Run the frontend development server:

```bash
npm run frontend
```

Build the backend Lambda functions:

```bash
npm run backend
```

### Infrastructure Deployment

Navigate to the infrastructure package:

```bash
cd packages/infrastructure
```

Bootstrap CDK (first time only):

```bash
npx cdk bootstrap --context environment=dev
```

Deploy all stacks to dev environment:

```bash
npx cdk deploy --all --context environment=dev
```

Deploy to other environments:

```bash
npx cdk deploy --all --context environment=staging
npx cdk deploy --all --context environment=prod
```

### Available Scripts

- `npm run lint` - Run ESLint on all workspaces
- `npm run format` - Format code with Prettier
- `npm run frontend` - Start frontend development server
- `npm run backend` - Build backend Lambda functions
- `npm run infra` - Run CDK commands in infrastructure workspace

## Architecture

The application uses a serverless architecture on AWS:

- **Frontend**: React with Tailwind CSS, hosted on S3 + CloudFront
- **Backend**: AWS Lambda functions (Node.js 18.x)
- **Database**: DynamoDB with on-demand billing
- **API**: API Gateway (REST + WebSocket)
- **Infrastructure**: AWS CDK with TypeScript

## Environment Configuration

Environment-specific configuration is managed in `packages/infrastructure/cdk.json`:

- **dev**: Development environment
- **staging**: Staging environment for testing
- **prod**: Production environment

Update the account IDs and domain names in `cdk.json` before deploying.

## Next Steps

1. Update AWS account IDs in `packages/infrastructure/cdk.json`
2. Implement Lambda function handlers in `packages/backend/src/`
3. Build React components in `packages/frontend/src/`
4. Deploy infrastructure with `cdk deploy`
5. Configure frontend environment variables with API endpoints

## License

Private - All rights reserved
