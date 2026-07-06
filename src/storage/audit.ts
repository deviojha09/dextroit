import crypto from "node:crypto";
import { pool } from "./db.js";
import type { NormalizedFinding } from "../review/schema.js";

export async function upsertReviewJob(params: {
  installationId: number;
  repositoryFullName: string;
  owner: string;
  repo: string;
  pullNumber: number;
  headSha: string;
  status: "queued" | "running" | "completed" | "failed" | "skipped";
}): Promise<string> {
  const id = crypto.randomUUID();
  const result = await pool.query<{ id: string }>(
    `
      INSERT INTO review_jobs (
        id, installation_id, repository_full_name, owner, repo,
        pull_number, head_sha, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (repository_full_name, pull_number, head_sha)
      DO UPDATE SET status = EXCLUDED.status, updated_at = now()
      RETURNING id
    `,
    [
      id,
      params.installationId,
      params.repositoryFullName,
      params.owner,
      params.repo,
      params.pullNumber,
      params.headSha,
      params.status
    ]
  );

  return result.rows[0]?.id ?? id;
}

export async function markReviewJob(params: {
  id: string;
  status: "completed" | "failed" | "skipped";
  failureReason?: string;
}): Promise<void> {
  await pool.query(
    `
      UPDATE review_jobs
      SET status = $2, failure_reason = $3, updated_at = now()
      WHERE id = $1
    `,
    [params.id, params.status, params.failureReason ?? null]
  );
}

export async function recordFindings(jobId: string, findings: NormalizedFinding[]): Promise<void> {
  for (const finding of findings) {
    await pool.query(
      `
        INSERT INTO review_findings (
          id, job_id, path, line, severity, title, body, confidence, posted
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `,
      [
        crypto.randomUUID(),
        jobId,
        finding.path,
        finding.line,
        finding.severity,
        finding.title,
        finding.body,
        finding.confidence,
        true
      ]
    );
  }
}
