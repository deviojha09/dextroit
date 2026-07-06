# Dextroit

Dextroit is an LLM-powered, production-oriented GitHub App that reviews pull requests and posts focused, actionable review comments.

## What It Does

- Listens to GitHub pull request webhooks.
- Fetches the changed files and diff for the PR head SHA.
- Runs deterministic guardrail checks.
- Runs an AI review with strict JSON output.
- Deduplicates and validates findings against changed diff lines.
- Posts a GitHub pull request review and updates a check run.

## Local Setup

```bash
npm install
docker compose up -d
cp .env.example .env
npm run dev
```

Run the worker in a second terminal:

```bash
npm run worker
```

## GitHub App Permissions

Required repository permissions:

- Metadata: read
- Contents: read
- Pull requests: write
- Checks: write
- Issues: write, only if slash commands are enabled

Webhook events:

- Pull request
- Issue comment

## Repository Config

Add `.dextroit.yml` to a reviewed repository:

```yaml
enabled: true
review_drafts: false
max_comments: 15
min_severity: medium
paths:
  ignore:
    - "dist/**"
    - "coverage/**"
    - "*.lock"
posting:
  inline_comments: true
  summary_comment: true
  request_changes_on: critical
```

## Deployment

Deploy the API and worker as two processes from the same image:

- API command: `node dist/server.js`
- Worker command: `node dist/worker.js`

Set `DRY_RUN=false` only after validating webhook delivery and check-run creation.

See [docs/deployment.md](docs/deployment.md) for the production rollout checklist.
