import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  PUBLIC_BASE_URL: z.string().url().optional(),
  GITHUB_APP_ID: z.coerce.number().int().positive(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  GITHUB_PRIVATE_KEY_BASE64: z.string().min(1),
  GITHUB_WEBHOOK_SECRET: z.string().min(16),
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_MODEL: z.string().default("gpt-4.1"),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  DRY_RUN: z.coerce.boolean().default(true),
  MAX_COMMENTS_PER_REVIEW: z.coerce.number().int().positive().default(15)
});

export const env = envSchema.parse(process.env);

export function githubPrivateKey(): string {
  return Buffer.from(env.GITHUB_PRIVATE_KEY_BASE64, "base64").toString("utf8");
}
