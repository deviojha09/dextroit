import type { FastifyInstance } from "fastify";
import { env } from "../config/env.js";
import { enqueueReview } from "../jobs/reviewQueue.js";
import { logger } from "../logger.js";
import { verifyGithubSignature } from "../security/webhook.js";

type PullRequestWebhook = {
  action: string;
  installation?: { id: number };
  repository: {
    full_name: string;
    name: string;
    owner: { login: string };
  };
  pull_request: {
    number: number;
    draft: boolean;
    head: { sha: string };
  };
};

type IssueCommentWebhook = {
  action: string;
  installation?: { id: number };
  repository: {
    full_name: string;
    name: string;
    owner: { login: string };
  };
  issue: {
    number: number;
    pull_request?: { url: string };
  };
  comment: {
    body: string;
  };
};

type ParsedGithubWebhook = {
  rawBody: Buffer;
  payload: unknown;
};

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function registerGithubWebhookRoute(app: FastifyInstance): void {
  app.removeContentTypeParser("application/json");
  app.addContentTypeParser("application/json", { parseAs: "buffer" }, (_request, body, done) => {
    try {
      const rawBody = body as Buffer;
      done(null, {
        rawBody,
        payload: JSON.parse(rawBody.toString("utf8"))
      } satisfies ParsedGithubWebhook);
    } catch (error) {
      done(error as Error);
    }
  });

  app.post("/webhooks/github", async (request, reply) => {
    const signature = firstHeader(request.headers["x-hub-signature-256"]);
    const event = firstHeader(request.headers["x-github-event"]);
    const delivery = firstHeader(request.headers["x-github-delivery"]);
    const body = request.body as ParsedGithubWebhook;

    if (!verifyGithubSignature(body.rawBody, signature, env.GITHUB_WEBHOOK_SECRET)) {
      logger.warn({ delivery }, "rejected webhook with invalid signature");
      return reply.code(401).send({ error: "invalid signature" });
    }

    if (event === "pull_request") {
      const payload = body.payload as PullRequestWebhook;
      const supportedActions = new Set(["opened", "reopened", "synchronize", "ready_for_review"]);
      if (!supportedActions.has(payload.action)) {
        return reply.code(202).send({ ignored: true, action: payload.action });
      }

      if (!payload.installation?.id) {
        return reply.code(400).send({ error: "missing installation id" });
      }

      await enqueueReview({
        installationId: payload.installation.id,
        repositoryFullName: payload.repository.full_name,
        owner: payload.repository.owner.login,
        repo: payload.repository.name,
        pullNumber: payload.pull_request.number,
        headSha: payload.pull_request.head.sha,
        draft: payload.pull_request.draft
      });

      return reply.code(202).send({ queued: true });
    }

    if (event === "issue_comment") {
      const payload = body.payload as IssueCommentWebhook;
      const command = payload.comment.body.trim().toLowerCase();
      if (payload.action !== "created" || command !== "/dextroit review" || !payload.issue.pull_request) {
        return reply.code(202).send({ ignored: true });
      }

      if (!payload.installation?.id) {
        return reply.code(400).send({ error: "missing installation id" });
      }

      await enqueueReview({
        installationId: payload.installation.id,
        repositoryFullName: payload.repository.full_name,
        owner: payload.repository.owner.login,
        repo: payload.repository.name,
        pullNumber: payload.issue.number,
        headSha: "latest",
        draft: false
      });

      return reply.code(202).send({ queued: true });
    }

    return reply.code(202).send({ ignored: true });
  });
}
