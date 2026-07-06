import { z } from "zod";

export const repoConfigSchema = z.object({
  enabled: z.boolean().default(true),
  review_drafts: z.boolean().default(false),
  max_comments: z.number().int().positive().max(50).default(15),
  min_severity: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  paths: z
    .object({
      ignore: z.array(z.string()).default([])
    })
    .default({ ignore: [] }),
  posting: z
    .object({
      inline_comments: z.boolean().default(true),
      summary_comment: z.boolean().default(true),
      request_changes_on: z.enum(["never", "critical", "high"]).default("critical")
    })
    .default({
      inline_comments: true,
      summary_comment: true,
      request_changes_on: "critical"
    })
});

export type RepoConfig = z.infer<typeof repoConfigSchema>;

export const defaultRepoConfig = repoConfigSchema.parse({});
