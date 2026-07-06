import { Queue } from "bullmq";
import Redis from "ioredis";
import { env } from "../config/env.js";
import { logger } from "../logger.js";

export type ReviewJobData = {
  installationId: number;
  repositoryFullName: string;
  owner: string;
  repo: string;
  pullNumber: number;
  headSha: string;
  draft: boolean;
};

const connection = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null
});

export const reviewQueue = new Queue<ReviewJobData>("reviews", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 30_000 },
    removeOnComplete: 200,
    removeOnFail: 500
  }
});

export async function enqueueReview(data: ReviewJobData): Promise<void> {
  const jobId = `${data.repositoryFullName}#${data.pullNumber}:${data.headSha}`;
  await reviewQueue.add("review-pr", data, { jobId });
  logger.info({ jobId }, "queued review");
}

export { connection as reviewQueueConnection };
