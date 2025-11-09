# Festival Trivia App - Design Document

## Overview

The Festival Trivia App is a real-time multiplayer trivia system built with a serverless architecture on AWS. The system uses React with Tailwind CSS for the frontend, AWS Lambda for serverless compute, DynamoDB for data persistence, and WebSocket API Gateway for real-time bidirectional communication. The architecture is designed to stay within AWS Free Tier limits while supporting up to 100 concurrent players.

## Architecture

### System Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        PC[Player Client<br/>React + Tailwind]
        AC[Admin Client<br/>React + Tailwind]
        QR[QR Code<br/>Registration Link]
    end

    subgraph "AWS Cloud - Free Tier"
        subgraph "API Layer"
            APIGW[API Gateway<br/>REST API]
            WSAPI[API Gateway<br/>WebSocket API]
        end
        
        subgraph "Compute Layer"
            AUTH[Lambda<br/>Authentication]
            REG[Lambda<br/>Registration]
            GAME[Lambda<br/>Game Controller]
            ADMIN[Lambda<br/>Admin Operations]
            WS_CONN[Lambda<br/>WebSocket Connect]
            WS_MSG[Lambda<br/>WebSocket Message]
            WS_DISC[Lambda<br/>WebSocket Disconnect]
        end
        
        subgraph "Data Layer"
            DDB_USERS[(DynamoDB<br/>Users Table)]
            DDB_GAMES[(DynamoDB<br/>Games Table)]
            DDB_QUESTIONS[(DynamoDB<br/>Questions Table)]
            DDB_ANSWERS[(DynamoDB<br/>Answers Table)]
            DDB_CONN[(DynamoDB<br/>Connections Table)]
        end
        
        subgraph "Storage"
            S3[S3 Bucket<br/>Static Assets]
        end
    end

    QR -->|Scan| PC
    PC <-->|HTTPS| APIGW
    PC <-->|WSS| WSAPI
    AC <-->|HTTPS| APIGW
    AC <-->|WSS| WSAPI
    
    APIGW --> AUTH
    APIGW --> REG
    APIGW --> ADMIN
    
    WSAPI --> WS_CONN
    WSAPI --> WS_MSG
    WSAPI --> WS_DISC
    
    WS_MSG --> GAME
    ADMIN --> GAME
    
    AUTH --> DDB_USERS
    REG --> DDB_USERS
    GAME --> DDB_GAMES
    GAME --> DDB_QUESTIONS
    GAME --> DDB_ANSWERS
    ADMIN --> DDB_QUESTIONS
    ADMIN --> DDB_GAMES
    WS_CONN --> DDB_CONN
    WS_DISC --> DDB_CONN
    WS_MSG --> DDB_CONN
    
    S3 -->|CloudFront| PC
    S3 -->|CloudFront| AC

    style PC fill:#e1f5ff
    style AC fill:#fff4e1
    style APIGW fill:#ff9999
    style WSAPI fill:#ff9999
    style DDB_USERS fill:#99ff99
    style DDB_GAMES fill:#99ff99
    style DDB_QUESTIONS fill:#99ff99
    style DDB_ANSWERS fill:#99ff99
    style DDB_CONN fill:#99ff99
```

### Technology Stack

**Frontend:**
- React 18+ with TypeScript
- Tailwind CSS for styling
- WebSocket client for real-time communication
- React Router for navigation
- Zustand for state management

**Backend:**
- AWS Lambda (Node.js 18.x runtime)
- API Gateway (REST + WebSocket)
- DynamoDB for data persistence
- S3 + CloudFront for static hosting

**Infrastructure:**
- AWS CDK (Cloud Development Kit) with TypeScript
- CDK constructs for all AWS resources
- CDK Pipelines for CI/CD automation
- Multi-environment support (dev/staging/prod)

**Free Tier Considerations:**
- Lambda: 1M free requests/month, 400,000 GB-seconds compute
- DynamoDB: 25 GB storage, 25 read/write capacity units
- API Gateway: 1M API calls/month (12 months free)
- S3: 5 GB storage, 20,000 GET requests
- CloudFront: 50 GB data transfer out

## Components and Interfaces

### Frontend Components

#### Player Application

**Pages:**
- `RegistrationPage`: QR code landing page with sign-up form
- `LobbyPage`: Waiting room before game starts
- `GamePage`: Active trivia gameplay interface
- `LeaderboardPage`: Real-time rankings display

**Key Components:**
- `QuestionCard`: Displays question with 4 answer options
- `CountdownTimer`: Visual countdown for answer time window
- `AnswerButton`: Interactive button for answer selection
- `ScoreDisplay`: Shows current player score and rank
- `LeaderboardTable`: Top 10 players with scores
- `ConnectionStatus`: WebSocket connection indicator
- `FeedbackModal`: Shows correct answer and points earned

#### Admin Application

**Pages:**
- `AdminLogin`: Authentication for admin users
- `DashboardPage`: Game control center
- `QuestionManagement`: CRUD operations for questions
- `LiveGameMonitor`: Real-time game statistics

**Key Components:**
- `GameControls`: Start/pause/stop game buttons
- `QuestionEditor`: Form for creating/editing questions
- `QuestionList`: Table of all questions with actions
- `LiveStats`: Real-time player count and engagement metrics
- `PlayerList`: Connected players with status

### Backend Services

#### Authentication Service
```typescript
interface AuthService {
  // Admin authentication
  loginAdmin(username: string, password: string): Promise<AuthToken>
  validateToken(token: string): Promise<boolean>
  
  // Player session management
  createPlayerSession(playerId: string): Promise<SessionToken>
  validatePlayerSession(token: string): Promise<PlayerId>
}
```

#### Registration Service
```typescript
interface RegistrationService {
  // Player registration
  registerPlayer(username: string, email?: string): Promise<Player>
  checkUsernameAvailability(username: string): Promise<boolean>
  getPlayer(playerId: string): Promise<Player>
}
```

#### Game Controller Service
```typescript
interface GameControllerService {
  // Game lifecycle
  createGame(adminId: string, questionIds: string[]): Promise<Game>
  startGame(gameId: string): Promise<void>
  pauseGame(gameId: string): Promise<void>
  resumeGame(gameId: string): Promise<void>
  endGame(gameId: string): Promise<GameResults>
  
  // Question flow
  startQuestionRound(gameId: string, questionId: string): Promise<void>
  endQuestionRound(gameId: string): Promise<RoundResults>
  
  // Answer processing
  submitAnswer(gameId: string, playerId: string, answerId: string, timestamp: number): Promise<AnswerResult>
  
  // Leaderboard
  getLeaderboard(gameId: string, limit: number): Promise<LeaderboardEntry[]>
  getPlayerRank(gameId: string, playerId: string): Promise<number>
}
```

#### Question Management Service
```typescript
interface QuestionManagementService {
  createQuestion(question: QuestionInput): Promise<Question>
  updateQuestion(questionId: string, updates: Partial<QuestionInput>): Promise<Question>
  deleteQuestion(questionId: string): Promise<void>
  getQuestion(questionId: string): Promise<Question>
  listQuestions(filters?: QuestionFilters): Promise<Question[]>
}
```

#### WebSocket Connection Manager
```typescript
interface WebSocketManager {
  // Connection lifecycle
  handleConnect(connectionId: string, playerId: string): Promise<void>
  handleDisconnect(connectionId: string): Promise<void>
  
  // Message broadcasting
  broadcastToGame(gameId: string, message: GameMessage): Promise<void>
  sendToPlayer(playerId: string, message: GameMessage): Promise<void>
  sendToConnection(connectionId: string, message: GameMessage): Promise<void>
}
```

## Data Models

### DynamoDB Tables

#### Users Table
```typescript
interface User {
  PK: string;              // "USER#<userId>"
  SK: string;              // "PROFILE"
  userId: string;          // UUID
  username: string;        // Unique username
  email?: string;          // Optional email
  role: 'player' | 'admin';
  createdAt: number;       // Unix timestamp
  lastActive: number;      // Unix timestamp
  
  // GSI for username lookup
  GSI1PK: string;          // "USERNAME#<username>"
  GSI1SK: string;          // "USER"
}

// Admin user (separate item)
interface AdminUser extends User {
  passwordHash: string;    // Bcrypt hash
  salt: string;
}
```

#### Games Table
```typescript
interface Game {
  PK: string;              // "GAME#<gameId>"
  SK: string;              // "METADATA"
  gameId: string;          // UUID
  status: 'pending' | 'active' | 'paused' | 'completed';
  createdBy: string;       // Admin userId
  questionIds: string[];   // Ordered list of question IDs
  currentQuestionIndex: number;
  currentQuestionStartTime?: number;
  createdAt: number;
  startedAt?: number;
  endedAt?: number;
  
  // GSI for active games
  GSI1PK: string;          // "GAMES"
  GSI1SK: string;          // "<status>#<createdAt>"
}

// Player participation in game
interface GamePlayer {
  PK: string;              // "GAME#<gameId>"
  SK: string;              // "PLAYER#<playerId>"
  playerId: string;
  username: string;
  score: number;
  totalResponseTime: number; // For tiebreaking
  joinedAt: number;
  lastAnswerAt?: number;
}
```

#### Questions Table
```typescript
interface Question {
  PK: string;              // "QUESTION#<questionId>"
  SK: string;              // "METADATA"
  questionId: string;      // UUID
  text: string;            // Question text
  options: AnswerOption[]; // 4 answer options
  correctAnswerId: string; // ID of correct answer
  timeWindow: number;      // Seconds (5-60)
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  createdBy: string;       // Admin userId
  createdAt: number;
  updatedAt: number;
}

interface AnswerOption {
  id: string;              // UUID
  text: string;
  order: number;           // 0-3
}
```

#### Answers Table
```typescript
interface Answer {
  PK: string;              // "GAME#<gameId>#QUESTION#<questionId>"
  SK: string;              // "PLAYER#<playerId>"
  gameId: string;
  questionId: string;
  playerId: string;
  selectedAnswerId: string;
  isCorrect: boolean;
  responseTime: number;    // Milliseconds from question start
  pointsEarned: number;
  submittedAt: number;     // Unix timestamp
}

// Question statistics (aggregated)
interface QuestionStats {
  PK: string;              // "GAME#<gameId>#QUESTION#<questionId>"
  SK: string;              // "STATS"
  totalAnswers: number;
  correctAnswers: number;
  averageResponseTime: number;
  answerDistribution: {    // Count per answer option
    [answerId: string]: number;
  };
}
```

#### Connections Table
```typescript
interface Connection {
  PK: string;              // "CONNECTION#<connectionId>"
  SK: string;              // "METADATA"
  connectionId: string;    // WebSocket connection ID
  playerId: string;
  gameId?: string;
  connectedAt: number;
  lastPingAt: number;
  
  // GSI for player lookup
  GSI1PK: string;          // "PLAYER#<playerId>"
  GSI1SK: string;          // "<connectedAt>"
  
  // TTL for automatic cleanup
  ttl: number;             // Unix timestamp (24 hours)
}
```

### WebSocket Message Formats

#### Client to Server Messages
```typescript
type ClientMessage = 
  | { type: 'join_game', gameId: string, playerId: string }
  | { type: 'submit_answer', gameId: string, questionId: string, answerId: string, timestamp: number }
  | { type: 'ping' }
  | { type: 'leave_game', gameId: string };
```

#### Server to Client Messages
```typescript
type ServerMessage =
  | { type: 'game_started', gameId: string, totalQuestions: number }
  | { type: 'question_start', question: QuestionData, timeWindow: number, startTime: number }
  | { type: 'question_end', correctAnswerId: string, stats: QuestionStats }
  | { type: 'answer_received', isCorrect: boolean, pointsEarned: number }
  | { type: 'leaderboard_update', leaderboard: LeaderboardEntry[], yourRank: number }
  | { type: 'game_paused' }
  | { type: 'game_resumed' }
  | { type: 'game_ended', finalResults: GameResults }
  | { type: 'player_joined', playerCount: number }
  | { type: 'player_left', playerCount: number }
  | { type: 'error', message: string }
  | { type: 'pong' };

interface QuestionData {
  questionId: string;
  text: string;
  options: { id: string, text: string, order: number }[];
  // Note: correctAnswerId is NOT sent to clients
}
```

## Scoring Algorithm

Points are calculated based on correctness and speed:

```typescript
function calculatePoints(isCorrect: boolean, responseTime: number, timeWindow: number): number {
  if (!isCorrect) return 0;
  
  const basePoints = 1000;
  const speedBonus = Math.floor((1 - (responseTime / (timeWindow * 1000))) * 500);
  
  return basePoints + Math.max(0, speedBonus);
}
```

- Correct answer: 1000 base points
- Speed bonus: Up to 500 points (linear decay based on response time)
- Incorrect answer: 0 points
- No answer: 0 points

## Error Handling

### Frontend Error Handling

**WebSocket Connection Errors:**
- Automatic reconnection with exponential backoff (1s, 2s, 4s, 8s, max 30s)
- Display connection status indicator to user
- Queue messages during disconnection, send on reconnect
- Restore game state from server on reconnection

**API Request Errors:**
- Retry failed requests up to 3 times with exponential backoff
- Display user-friendly error messages
- Log errors to console for debugging
- Graceful degradation when features unavailable

**Validation Errors:**
- Client-side validation before API calls
- Display inline validation messages
- Prevent form submission until valid

### Backend Error Handling

**Lambda Error Handling:**
- Try-catch blocks around all async operations
- Structured error logging with context
- Return appropriate HTTP status codes
- Sanitize error messages before sending to client

**DynamoDB Error Handling:**
- Handle ProvisionedThroughputExceededException with retry logic
- Handle ConditionalCheckFailedException for optimistic locking
- Implement circuit breaker pattern for repeated failures
- Use exponential backoff for retries

**WebSocket Error Handling:**
- Handle GoneException when connection no longer exists
- Clean up stale connections from database
- Broadcast errors only to affected connections
- Log all WebSocket errors for monitoring

## Testing Strategy

### Unit Testing

**Frontend:**
- Component rendering tests with React Testing Library
- State management tests for Zustand stores
- WebSocket message handling tests with mock WebSocket
- Utility function tests (scoring, time formatting, etc.)
- Target: 80% code coverage

**Backend:**
- Lambda handler tests with mocked AWS SDK
- Service layer tests with mocked DynamoDB
- Business logic tests (scoring, game flow, etc.)
- Validation tests for input data
- Target: 85% code coverage

### Integration Testing

**API Integration:**
- Test REST API endpoints with actual Lambda invocations
- Test WebSocket connection lifecycle
- Test game flow from start to end
- Test concurrent player interactions
- Use LocalStack for local AWS service emulation

**Database Integration:**
- Test DynamoDB queries and indexes
- Test transaction handling
- Test TTL cleanup behavior
- Use DynamoDB Local for testing

### End-to-End Testing

**User Flows:**
- Player registration and game join flow
- Complete game session with multiple players
- Admin game control operations
- Leaderboard updates during gameplay
- Reconnection scenarios

**Tools:**
- Playwright or Cypress for browser automation
- Multiple browser instances to simulate concurrent players
- Test against deployed staging environment

### Performance Testing

**Load Testing:**
- Simulate 100 concurrent players
- Measure response times under load
- Monitor AWS resource usage
- Verify free tier limits not exceeded
- Tools: Artillery or k6

**Stress Testing:**
- Test system behavior at capacity limits
- Identify bottlenecks
- Test graceful degradation

## Security Considerations

**Authentication:**
- Admin passwords hashed with bcrypt (cost factor 12)
- JWT tokens for admin sessions (1 hour expiration)
- Player sessions with secure random tokens
- No sensitive data in WebSocket messages

**Authorization:**
- Verify admin role for all admin operations
- Validate player ownership of answers
- Prevent players from accessing other players' data
- Rate limiting on registration endpoint

**Data Protection:**
- HTTPS/WSS for all communications
- Input validation and sanitization
- SQL injection prevention (N/A for DynamoDB)
- XSS prevention with React's built-in escaping

**AWS Security:**
- Least privilege IAM roles for Lambda functions
- VPC not required (serverless architecture)
- CloudWatch logging enabled
- API Gateway throttling enabled

## Infrastructure as Code with AWS CDK

### CDK Stack Structure

The infrastructure will be organized into multiple CDK stacks for better modularity and deployment control:

**Stack Organization:**
```
festival-trivia-app/
├── lib/
│   ├── database-stack.ts          # DynamoDB tables
│   ├── api-stack.ts               # API Gateway (REST + WebSocket)
│   ├── lambda-stack.ts            # Lambda functions
│   ├── frontend-stack.ts          # S3 + CloudFront
│   └── pipeline-stack.ts          # CDK Pipelines for CI/CD
├── bin/
│   └── festival-trivia-app.ts     # CDK app entry point
└── cdk.json                        # CDK configuration
```

**Key CDK Constructs:**

1. **Database Stack:**
   - DynamoDB tables with GSIs
   - TTL configuration for Connections table
   - On-demand billing mode
   - Point-in-time recovery enabled

2. **API Stack:**
   - REST API Gateway with Lambda integrations
   - WebSocket API Gateway with route handlers
   - CORS configuration
   - Request validation
   - Throttling and rate limiting

3. **Lambda Stack:**
   - Lambda functions with appropriate IAM roles
   - Environment variables for configuration
   - Lambda layers for shared dependencies
   - CloudWatch log groups with retention policies

4. **Frontend Stack:**
   - S3 bucket for static hosting
   - CloudFront distribution with custom domain
   - Origin Access Identity for S3
   - Cache behaviors and TTL settings
   - SSL/TLS certificate (ACM)

5. **Pipeline Stack:**
   - CDK Pipelines for automated deployment
   - Source stage (GitHub/CodeCommit)
   - Build stage (npm build, tests)
   - Deploy stages (dev → staging → prod)
   - Manual approval for production

**Environment Configuration:**
```typescript
// cdk.json context
{
  "environments": {
    "dev": {
      "account": "123456789012",
      "region": "us-east-1",
      "domainName": "dev.trivia.example.com"
    },
    "staging": {
      "account": "123456789012",
      "region": "us-east-1",
      "domainName": "staging.trivia.example.com"
    },
    "prod": {
      "account": "123456789012",
      "region": "us-east-1",
      "domainName": "trivia.example.com"
    }
  }
}
```

**CDK Best Practices:**
- Use L2 constructs for higher-level abstractions
- Implement custom constructs for reusable patterns
- Tag all resources with environment and project metadata
- Use CDK aspects for cross-cutting concerns
- Implement removal policies for data retention
- Use CDK context for environment-specific values
- Enable CDK asset bundling for Lambda functions

## Deployment Strategy

**Infrastructure as Code:**
- AWS CDK (Cloud Development Kit) with TypeScript for infrastructure management
- Separate stacks for dev/staging/prod environments
- Environment-specific configuration via CDK context
- CDK constructs for Lambda, API Gateway, DynamoDB, S3, and CloudFront
- Automated resource tagging and naming conventions
- CDK Pipelines for continuous deployment

**CI/CD Pipeline:**
- GitHub Actions or AWS CodePipeline
- Automated testing on pull requests
- Automated deployment to staging on merge
- Manual approval for production deployment

**Monitoring:**
- CloudWatch Logs for Lambda functions
- CloudWatch Metrics for API Gateway
- DynamoDB metrics monitoring
- Custom metrics for game statistics
- Alarms for error rates and latency

**Rollback Strategy:**
- Lambda versioning and aliases
- Blue-green deployment for frontend
- Database migration rollback scripts
- Automated rollback on alarm triggers

## AWS Free Tier Optimization

**Lambda Optimization:**
- Minimize cold starts with provisioned concurrency (1 instance)
- Optimize memory allocation (128-512 MB)
- Reuse connections and SDK clients
- Keep functions under 1 second execution time

**DynamoDB Optimization:**
- Use on-demand pricing (pay per request)
- Implement efficient query patterns with GSIs
- Use batch operations where possible
- Enable TTL for automatic data cleanup
- Compress large items if needed

**API Gateway Optimization:**
- Cache responses where appropriate (leaderboard)
- Use WebSocket for real-time updates (reduces API calls)
- Implement request throttling
- Minimize payload sizes

**S3/CloudFront Optimization:**
- Enable compression for static assets
- Set appropriate cache headers
- Use CloudFront edge caching
- Minimize asset sizes (code splitting, image optimization)

**Cost Monitoring:**
- Set up billing alarms at 50%, 75%, 90% of free tier limits
- Monitor usage with AWS Cost Explorer
- Implement automatic scaling limits
- Regular review of resource usage
