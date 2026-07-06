import { z } from "zod";

export const severityRank = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4
} as const;

export const normalizedFindingSchema = z.object({
  path: z.string().min(1),
  line: z.number().int().positive(),
  severity: z.enum(["low", "medium", "high", "critical"]),
  title: z.string().min(3).max(120),
  body: z.string().min(20).max(2000),
  confidence: z.number().min(0).max(1)
});

export const reviewResultSchema = z.object({
  summary: z.string().min(1).max(3000),
  findings: z.array(normalizedFindingSchema).default([])
});

export type NormalizedFinding = z.infer<typeof normalizedFindingSchema>;
export type ReviewResult = z.infer<typeof reviewResultSchema>;
