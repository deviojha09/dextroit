import type { RepoConfig } from "../repoConfig/schema.js";
import { severityRank, type NormalizedFinding } from "./schema.js";

export function reviewBody(summary: string, findings: NormalizedFinding[], dryRun: boolean): string {
  const prefix = dryRun ? "**Dextroit dry run:** no comments were posted.\n\n" : "";
  if (findings.length === 0) {
    return `${prefix}${summary}\n\nNo blocking issues found in the changed lines.`;
  }

  const counts = findings.reduce<Record<string, number>>((acc, finding) => {
    acc[finding.severity] = (acc[finding.severity] ?? 0) + 1;
    return acc;
  }, {});

  const countText = Object.entries(counts)
    .map(([severity, count]) => `${count} ${severity}`)
    .join(", ");

  return `${prefix}${summary}\n\nDextroit found ${countText} item(s).`;
}

export function reviewEvent(config: RepoConfig, findings: NormalizedFinding[]): "COMMENT" | "REQUEST_CHANGES" {
  if (config.posting.request_changes_on === "never") {
    return "COMMENT";
  }

  const threshold = config.posting.request_changes_on === "critical" ? severityRank.critical : severityRank.high;
  return findings.some((finding) => severityRank[finding.severity] >= threshold) ? "REQUEST_CHANGES" : "COMMENT";
}
