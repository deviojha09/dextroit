import type { RepoConfig } from "../repoConfig/schema.js";
import { severityRank, type NormalizedFinding } from "./schema.js";

export function filterFindings(params: {
  findings: NormalizedFinding[];
  changedLines: Set<string>;
  config: RepoConfig;
  globalMax: number;
}): NormalizedFinding[] {
  const minRank = severityRank[params.config.min_severity];
  const seen = new Set<string>();
  const max = Math.min(params.config.max_comments, params.globalMax);

  return params.findings
    .filter((finding) => severityRank[finding.severity] >= minRank)
    .filter((finding) => finding.confidence >= 0.6)
    .filter((finding) => params.changedLines.has(`${finding.path}:${finding.line}`))
    .filter((finding) => {
      const key = `${finding.path}:${finding.line}:${finding.title.toLowerCase()}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .sort((a, b) => severityRank[b.severity] - severityRank[a.severity] || b.confidence - a.confidence)
    .slice(0, max);
}
