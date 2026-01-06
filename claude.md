# Project Guidelines - Books API

## Project Overview
RESTful Books API built with AWS Serverless Architecture:
- **API Gateway** - RESTful endpoints
- **Lambda Functions** - Business logic (TypeScript)
- **DynamoDB** - Data persistence
- **Cognito** - Authentication/Authorization
- **X-Ray** - Distributed tracing
- **SAM** - Infrastructure as Code
- **CDK** - CI/CD Pipeline

## Tech Stack
- **Runtime**: Node.js v22.6.0 (ES Modules)
- **Language**: TypeScript (ES2020 target, strict mode disabled)
- **Build**: esbuild + tsc
- **Testing**: Mocha + Chai + Sinon
- **AWS Services**: Lambda, API Gateway, DynamoDB, Cognito, X-Ray
- **IaC**: AWS SAM (template.yml)
- **CI/CD**: AWS CDK (TypeScript)

## Commands
- `npm run build` - Compile TypeScript to dist/
- `npm run test` - Run all tests (unit + e2e)
- `npm run test:create` - Test CreateBook function
- `npm run test:get-all` - Test GetAllBooks function
- `npm run test:e2e` - End-to-end integration tests
- `npm start` - Build and start local Express server
- `sam build` - Build Lambda functions for deployment
- `sam sync --stack-name <stack> --watch` - Hot-reload development

## Project Structure
```
demo-claude/
├── src/
│   └── books/
│       ├── create/           # CreateBook Lambda + tests
│       ├── get-all/          # GetAllBooks Lambda + tests
│       ├── create-pre-traffic/  # Pre-deployment smoke test
│       └── tests/            # E2E integration tests
├── pipeline/                 # CDK CI/CD pipeline definition
├── events/                   # SAM local test events
├── template.yml              # SAM infrastructure template
├── server.js                 # Local development Express server
└── local-db.js              # In-memory DynamoDB for local dev
```

## Code Conventions

### Files & Naming
- Lambda handlers: `index.ts` in function-specific directories
- Tests: `*.spec.ts` in `tests/` subdirectories
- Types: Define alongside implementation
- One Lambda function per directory

### TypeScript
- **Note**: `noImplicitAny: false` in this project (not strict)
- Use `any` when AWS SDK types are unclear
- Define interfaces for DynamoDB items and API responses
- Export handler types using `@types/aws-lambda`
- Target ES2020, use ES Modules (`import`/`export`)

### Lambda Patterns
- Export named handler function (e.g., `export const handler`)
- Use `APIGatewayProxyEvent` and `APIGatewayProxyResult` types
- Conditional logic: Skip X-Ray in local mode (`AWS_SAM_LOCAL`)
- Environment variables: `TABLE_NAME`, `AWS_REGION`
- Return proper HTTP status codes (200, 201, 400, 500)

### Error Handling
- All Lambda handlers: wrap in try-catch, return 500 on failure
- Never swallow errors silently
- Log errors to CloudWatch with context
- DynamoDB errors: check for conditional check failures

### Imports Order
1. AWS SDK imports (`aws-sdk`, `aws-xray-sdk-core`)
2. External packages (`uuid`, `dotenv`)
3. Type imports (`@types/aws-lambda`)
4. Relative imports

### AWS Specific
- **DynamoDB**: Use DocumentClient for JSON-like operations
- **X-Ray**: Wrap SDK clients only in production (not local)
- **Cognito**: CreateBook requires auth, GetAllBooks is public
- **Environment Detection**: Check `process.env.AWS_SAM_LOCAL`

## Quality Gates (Before Commit)
1. ✅ `npm run build` compiles without errors
2. ✅ `npm run test` passes (unit + e2e)
3. ✅ Lambda functions follow SAM template metadata (esbuild config)
4. ✅ No hardcoded table names (use `process.env.TABLE_NAME`)

## Local Development Workflow
1. Start local DynamoDB: `docker run -d -p 8000:8000 amazon/dynamodb-local`
2. Create table: `aws dynamodb create-table --table-name books ...`
3. Test functions: `sam local invoke CreateBook -e events/create-book-request.json`
4. Or use Express server: `npm start` (runs on port from .env)

## Deployment Strategies (Per Environment)
- **Staging**: Blue/green deployment to alias
- **Production**: Gradual traffic shifting with CloudWatch alarms
  - Pre-traffic smoke test for CreateBook
  - Auto-rollback on errors

## Common Pitfalls
- Don't enable X-Ray locally (breaks SAM local invoke)
- Don't forget `await` on DynamoDB promises
- Don't hardcode AWS resources - use CloudFormation refs in template.yml
- Don't skip authorization config in API Gateway events
- Don't use `require()` - project uses ES Modules (`import`)

## CI/CD Pipeline (AWS CDK)
**Flow**: Source (GitHub) → Build (CodeBuild) → Deploy Staging → E2E Tests → Manual Approval → Deploy Production

**Key Files**:
- [pipeline/lib/pipeline_stack.ts](pipeline/lib/pipeline_stack.ts) - CDK pipeline definition
- [template.yml](template.yml) - SAM infrastructure template
- Update `gitRepo`, `gitOwner`, `gitBranch` before deploying pipeline

**Setup**:
```bash
cd pipeline
npm i
export ACCOUNT_ID=$(aws sts get-caller-identity --query 'Account' --output text)
export AWS_REGION=$(aws configure get region)
cdk bootstrap aws://$ACCOUNT_ID/$AWS_REGION
cdk deploy
```

## Testing Strategy
- **Unit Tests**: Mock DynamoDB with `aws-sdk-mock` and Sinon
- **E2E Tests**: Docker container with local DynamoDB
- **Pre-Traffic Hook**: Lambda smoke test before production deployment
- **Integration**: Mocha test suite validates CreateBook + GetAllBooks

## Monitoring & Observability
- **Logs**: CloudWatch Logs (use `sam logs -n <FunctionName> --tail`)
- **Tracing**: X-Ray service map for API performance analysis
- **Alarms**: Production deployments monitored by CloudWatch alarms
- **Metrics**: Track function errors, duration, invocations

## API Endpoints
- `POST /books` - Create new book (🔒 Requires Cognito OAuth token)
- `GET /books` - Get all books (🌐 Public access)

## Authentication Flow (Cognito)
1. User signs up via Cognito User Pool
2. Admin confirms user in AWS Console (or auto-confirm in code)
3. User gets OAuth2 token via implicit grant flow
4. Token included in `Authorization` header for POST requests
5. API Gateway validates token before invoking CreateBook Lambda