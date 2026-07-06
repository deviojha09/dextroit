import { env } from "../config/env.js";
import type { InstallationOctokit } from "./app.js";
import type { NormalizedFinding } from "../review/schema.js";

export async function createCheckRun(params: {
  octokit: InstallationOctokit;
  owner: string;
  repo: string;
  headSha: string;
  name: string;
}) {
  if (env.DRY_RUN) {
    return undefined;
  }

  return params.octokit.rest.checks.create({
    owner: params.owner,
    repo: params.repo,
    name: params.name,
    head_sha: params.headSha,
    status: "in_progress"
  });
}

export async function completeCheckRun(params: {
  octokit: InstallationOctokit;
  owner: string;
  repo: string;
  checkRunId?: number;
  conclusion: "success" | "neutral" | "failure";
  title: string;
  summary: string;
}) {
  if (env.DRY_RUN || !params.checkRunId) {
    return;
  }

  await params.octokit.rest.checks.update({
    owner: params.owner,
    repo: params.repo,
    check_run_id: params.checkRunId,
    status: "completed",
    conclusion: params.conclusion,
    output: {
      title: params.title,
      summary: params.summary
    }
  });
}

export async function postPullRequestReview(params: {
  octokit: InstallationOctokit;
  owner: string;
  repo: string;
  pullNumber: number;
  commitId: string;
  findings: NormalizedFinding[];
  body: string;
  event: "COMMENT" | "REQUEST_CHANGES";
}) {
  if (env.DRY_RUN) {
    return;
  }

  await params.octokit.rest.pulls.createReview({
    owner: params.owner,
    repo: params.repo,
    pull_number: params.pullNumber,
    commit_id: params.commitId,
    body: params.body,
    event: params.event,
    comments: params.findings.map((finding) => ({
      path: finding.path,
      line: finding.line,
      side: "RIGHT",
      body: `**${finding.severity.toUpperCase()}: ${finding.title}**\n\n${finding.body}`
    }))
  });
}
