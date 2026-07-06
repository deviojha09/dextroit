import { QueueEvents, Worker } from "bullmq";
import { reviewQueueConnection, type ReviewJobData } from "./reviewQueue.js";
import { runReview } from "../review/runReview.js";

export const reviewQueueEvents = new QueueEvents("reviews", {
  connection: reviewQueueConnection
});

export const reviewWorker = new Worker<ReviewJobData>(
  "reviews",
  async (job) => runReview(job.data),
  { connection: reviewQueueConnection, concurrency: 3 }
);
