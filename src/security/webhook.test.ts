import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyGithubSignature } from "./webhook.js";

describe("verifyGithubSignature", () => {
  it("accepts valid GitHub sha256 signatures", () => {
    const secret = "a-webhook-secret-value";
    const body = Buffer.from(JSON.stringify({ ok: true }));
    const signature = `sha256=${crypto.createHmac("sha256", secret).update(body).digest("hex")}`;

    expect(verifyGithubSignature(body, signature, secret)).toBe(true);
  });
});
