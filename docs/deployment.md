# Deployment

Dextroit runs as two independently scalable processes from the same container image.

## Runtime Processes

API:

```bash
node dist/server.js
```

Worker:

```bash
node dist/worker.js
```

## Required Services

- Postgres for audit records.
- Redis for the review queue.
- Public HTTPS endpoint for GitHub webhooks.
- Secret manager for GitHub App private key, webhook secret, and model provider key.

## Required Environment Variables

See `.env.example`.

`GITHUB_PRIVATE_KEY_BASE64` should contain the full PEM private key base64-encoded:

```bash
base64 -i private-key.pem
```

## Safe Rollout

1. Deploy API and worker with `DRY_RUN=true`.
2. Register the GitHub App webhook URL: `https://your-domain/webhooks/github`.
3. Install the app on one test repository.
4. Open a test PR and confirm jobs are queued and check runs are created.
5. Set `DRY_RUN=false` after validating comments on a non-production repo.
6. Install on Homigo and keep `min_severity: medium` for the first week.

## Suggested Production Targets

AWS:

- ECS Fargate for API and worker services.
- RDS Postgres.
- ElastiCache Redis.
- Secrets Manager.
- Application Load Balancer with TLS.

Render/Fly/Railway:

- One web service for the API.
- One worker service.
- Managed Postgres.
- Managed Redis.

## GitHub App Setup

Use `github-app-manifest.example.json` as the starting manifest.

Repository permissions:

- Metadata: read
- Contents: read
- Pull requests: write
- Checks: write
- Issues: write

Webhook events:

- Pull request
- Issue comment
