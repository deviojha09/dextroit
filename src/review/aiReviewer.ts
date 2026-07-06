import OpenAI from "openai";
import { env } from "../config/env.js";
import { reviewResultSchema, type ReviewResult } from "./schema.js";

const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

export async function aiReview(params: {
  repositoryFullName: string;
  pullNumber: number;
  diff: string;
}): Promise<ReviewResult> {
  if (params.diff.trim().length === 0) {
    return { summary: "No reviewable textual diff was available.", findings: [] };
  }

  const response = await openai.chat.completions.create({
    model: env.OPENAI_MODEL,
    temperature: 0.1,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You are Dextroit, a senior GitHub pull request reviewer. Return only JSON matching {summary:string, findings:Array<{path,line,severity,title,body,confidence}>}. Comment only on likely bugs, security problems, data loss risks, broken contracts, missing tests for risky behavior, or concrete maintainability risks. Avoid style nits."
      },
      {
        role: "user",
        content: `Review ${params.repositoryFullName} PR #${params.pullNumber}.\n\nDiff:\n${params.diff}`
      }
    ]
  });

  const content = response.choices[0]?.message.content ?? "{}";
  return reviewResultSchema.parse(JSON.parse(content));
}
