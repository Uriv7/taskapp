# TaskApp — Docker + AWS Deployment Guide

A minimal Node.js/Express task manager with REST API and web UI.

---

## Local Development

```bash
npm install
npm start          # http://localhost:3000
```

---

## Docker (Local)

```bash
# Build & run
docker build -t taskapp .
docker run -p 3000:3000 taskapp

# Or with compose
docker-compose up --build
```

---

## Deploy to AWS

### Option A — AWS App Runner (easiest, ~5 min)

1. Push image to ECR:
```bash
aws ecr create-repository --repository-name taskapp --region us-east-1

# Get login token
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com

# Tag & push
docker tag taskapp:latest <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/taskapp:latest
docker push <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/taskapp:latest
```

2. In AWS Console → App Runner → Create Service → select ECR image → Deploy.
   App Runner auto-scales, handles HTTPS, and health checks `/health`.

---

### Option B — ECS Fargate (production-grade)

```bash
# 1. Push to ECR (same steps as above)

# 2. Create ECS cluster
aws ecs create-cluster --cluster-name taskapp-cluster

# 3. Register task definition
aws ecs register-task-definition --cli-input-json file://ecs-task-def.json

# 4. Create service with ALB
aws ecs create-service \
  --cluster taskapp-cluster \
  --service-name taskapp-svc \
  --task-definition taskapp \
  --desired-count 2 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx],assignPublicIp=ENABLED}"
```

---

### Option C — EC2 (simplest server-based)

```bash
# SSH into EC2 (Amazon Linux 2)
sudo yum install -y docker
sudo service docker start

# Pull from ECR and run
docker pull <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/taskapp:latest
docker run -d -p 80:3000 --restart always taskapp:latest
```

---

## API Reference

| Method | Path            | Body           | Description       |
|--------|-----------------|----------------|-------------------|
| GET    | /api/tasks      | —              | List all tasks    |
| POST   | /api/tasks      | `{title}`      | Create task       |
| PATCH  | /api/tasks/:id  | `{done,title}` | Update task       |
| DELETE | /api/tasks/:id  | —              | Delete task       |
| GET    | /health         | —              | Health check      |

---

## Production Upgrade Path

- **Storage**: Replace in-memory array with DynamoDB or RDS PostgreSQL
- **Auth**: Add AWS Cognito or a JWT middleware
- **CI/CD**: GitHub Actions → ECR → ECS rolling deploy
- **Secrets**: Use AWS Secrets Manager for env vars
# taskapp
