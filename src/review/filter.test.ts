import { describe, expect, it } from "vitest";
import { defaultRepoConfig } from "../repoConfig/schema.js";
import { filterFindings } from "./filter.js";

describe("filterFindings", () => {
  it("keeps only confident findings on changed lines above configured severity", () => {
    const result = filterFindings({
      changedLines: new Set(["src/app.ts:10"]),
      config: defaultRepoConfig,
      globalMax: 15,
      findings: [
        {
          path: "src/app.ts",
          line: 10,
          severity: "high",
          title: "Bug",
          body: "This is a concrete issue on a changed line.",
          confidence: 0.9
        },
        {
          path: "src/app.ts",
          line: 11,
          severity: "high",
          title: "Wrong line",
          body: "This should not be posted because line 11 was not changed.",
          confidence: 0.9
        }
      ]
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe("Bug");
  });
});
