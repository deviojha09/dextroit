import Fastify from "fastify";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { env } from "./config/env.js";
import { logger } from "./logger.js";
import { registerGithubWebhookRoute } from "./webhooks/github.js";

const app = Fastify({
  logger,
  bodyLimit: 10 * 1024 * 1024
});

await app.register(helmet);
await app.register(rateLimit, {
  max: 120,
  timeWindow: "1 minute"
});

app.get("/healthz", async () => ({ ok: true }));
registerGithubWebhookRoute(app);

await app.listen({ port: env.PORT, host: "0.0.0.0" });
