import { env } from "../config/env.js";
import { compactDiff, changedLines } from "../github/diff.js";
import { installationOctokit } from "../github/app.js";
import { completeCheckRun, createCheckRun, postPullRequestReview } from "../github/reviews.js";
import type { ReviewJobData } from "../jobs/reviewQueue.js";
import { logger } from "../logger.js";
import { loadRepoConfig } from "../repoConfig/load.js";
import { markReviewJob, recordFindings, upsertReviewJob } from "../storage/audit.js";
import { aiReview } from "./aiReviewer.js";
import { filterFindings } from "./filter.js";
import { reviewBody, reviewEvent } from "./summary.js";
import { staticFindings } from "./staticRules.js";

export async function runReview(job: ReviewJobData): Promise<void> {
  let auditJobId: string | undefined;
  try {
    const octokit = await installationOctokit(job.installationId);
    const pull = await octokit.rest.pulls.get({
      owner: job.owner,
      repo: job.repo,
      pull_number: job.pullNumber
    });
    const headSha = job.headSha === "latest" ? pull.data.head.sha : job.headSha;

    auditJobId = await upsertReviewJob({
      installationId: job.installationId,
      repositoryFullName: job.repositoryFullName,
      owner: job.owner,
      repo: job.repo,
      pullNumber: job.pullNumber,
      headSha,
      status: "running"
    });

    const config = await loadRepoConfig({
      octokit,
      owner: job.owner,
      repo: job.repo,
      ref: headSha
    });

    if (!config.enabled || (job.draft && !config.review_drafts)) {
      logger.info({ job }, "skipping review by config");
      await markReviewJob({ id: auditJobId, status: "skipped" });
      return;
    }

    const checkRun = await createCheckRun({
      octokit,
      owner: job.owner,
      repo: job.repo,
      headSha,
      name: "Dextroit Review"
    });

    const files = await octokit.paginate(octokit.rest.pulls.listFiles, {
      owner: job.owner,
      repo: job.repo,
      pull_number: job.pullNumber,
      per_page: 100
    });

    const diff = compactDiff(files);
    const aiResult = await aiReview({
      repositoryFullName: job.repositoryFullName,
      pullNumber: job.pullNumber,
      diff
    });

    const findings = filterFindings({
      findings: [...staticFindings(files), ...aiResult.findings],
      changedLines: changedLines(files),
      config,
      globalMax: env.MAX_COMMENTS_PER_REVIEW
    });

    const body = reviewBody(aiResult.summary, findings, env.DRY_RUN);
    const event = reviewEvent(config, findings);

    await postPullRequestReview({
      octokit,
      owner: job.owner,
      repo: job.repo,
      pullNumber: job.pullNumber,
      commitId: headSha,
      findings,
      body,
      event
    });

    await recordFindings(auditJobId, findings);

    await completeCheckRun({
      octokit,
      owner: job.owner,
      repo: job.repo,
      checkRunId: checkRun?.data.id,
      conclusion: findings.some((finding) => finding.severity === "critical") ? "failure" : "success",
      title: findings.length === 0 ? "No blocking issues found" : `Found ${findings.length} review item(s)`,
      summary: body
    });

    await markReviewJob({ id: auditJobId, status: "completed" });
  } catch (error) {
    if (auditJobId) {
      await markReviewJob({
        id: auditJobId,
        status: "failed",
        failureReason: error instanceof Error ? error.message : "Unknown review failure"
      });
    }
    throw error;
  }
}
