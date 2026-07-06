import YAML from "yaml";
import type { InstallationOctokit } from "../github/app.js";
import { defaultRepoConfig, repoConfigSchema, type RepoConfig } from "./schema.js";

export async function loadRepoConfig(params: {
  octokit: InstallationOctokit;
  owner: string;
  repo: string;
  ref: string;
}): Promise<RepoConfig> {
  try {
    const response = await params.octokit.rest.repos.getContent({
      owner: params.owner,
      repo: params.repo,
      path: ".dextroit.yml",
      ref: params.ref
    });

    if (!response.data || typeof response.data !== "object" || !("content" in response.data)) {
      return defaultRepoConfig;
    }

    const content = response.data.content;
    if (typeof content !== "string") {
      return defaultRepoConfig;
    }

    const raw = Buffer.from(content, "base64").toString("utf8");
    return repoConfigSchema.parse(YAML.parse(raw) ?? {});
  } catch (error: unknown) {
    if (typeof error === "object" && error && "status" in error && error.status === 404) {
      return defaultRepoConfig;
    }

    throw error;
  }
}
