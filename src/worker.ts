import { reviewQueueEvents, reviewWorker } from "./jobs/reviewWorker.js";
import { logger } from "./logger.js";

reviewQueueEvents.on("failed", ({ jobId, failedReason }) => {
  logger.error({ jobId, failedReason }, "review job failed");
});

reviewQueueEvents.on("completed", ({ jobId }) => {
  logger.info({ jobId }, "review job completed");
});

logger.info("dextroit review worker started");

process.on("SIGTERM", async () => {
  logger.info("shutting down worker");
  await reviewWorker.close();
  await reviewQueueEvents.close();
});
