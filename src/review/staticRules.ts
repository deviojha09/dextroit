import type { ChangedFile } from "../github/diff.js";
import type { NormalizedFinding } from "./schema.js";

export function staticFindings(files: ChangedFile[]): NormalizedFinding[] {
  const findings: NormalizedFinding[] = [];

  for (const file of files) {
    if (!file.patch) {
      continue;
    }

    const lines = file.patch.split("\n");
    let newLine = 0;
    for (const patchLine of lines) {
      const header = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(patchLine);
      if (header) {
        newLine = Number(header[1]);
        continue;
      }

      if (patchLine.startsWith("+") && !patchLine.startsWith("+++")) {
        if (/password|secret|api[_-]?key|private[_-]?key/i.test(patchLine) && /=|:/.test(patchLine)) {
          findings.push({
            path: file.filename,
            line: newLine,
            severity: "critical",
            title: "Potential secret added",
            body: "This line appears to add a credential-like value. Remove it from the branch, rotate the secret if it was real, and load it through a secret manager or environment variable.",
            confidence: 0.8
          });
        }
        newLine += 1;
      } else if (!patchLine.startsWith("-")) {
        newLine += 1;
      }
    }
  }

  return findings;
}
