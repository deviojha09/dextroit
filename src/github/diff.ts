import type { RestEndpointMethodTypes } from "@octokit/rest";

export type ChangedFile = RestEndpointMethodTypes["pulls"]["listFiles"]["response"]["data"][number];

export type DiffLine = {
  path: string;
  line: number;
};

export function changedLines(files: ChangedFile[]): Set<string> {
  const lines = new Set<string>();
  for (const file of files) {
    if (!file.patch) {
      continue;
    }

    let newLine = 0;
    for (const patchLine of file.patch.split("\n")) {
      const header = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(patchLine);
      if (header) {
        newLine = Number(header[1]);
        continue;
      }

      if (patchLine.startsWith("+") && !patchLine.startsWith("+++")) {
        lines.add(`${file.filename}:${newLine}`);
        newLine += 1;
      } else if (patchLine.startsWith("-") && !patchLine.startsWith("---")) {
        continue;
      } else {
        newLine += 1;
      }
    }
  }

  return lines;
}

export function compactDiff(files: ChangedFile[], maxChars = 50_000): string {
  const chunks: string[] = [];
  for (const file of files) {
    if (!file.patch) {
      continue;
    }

    chunks.push(`diff -- ${file.filename}\n${file.patch}`);
    if (chunks.join("\n\n").length > maxChars) {
      break;
    }
  }

  return chunks.join("\n\n").slice(0, maxChars);
}
