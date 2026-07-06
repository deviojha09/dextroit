import { App } from "@octokit/app";
import { env, githubPrivateKey } from "../config/env.js";

export const githubApp = new App({
  appId: env.GITHUB_APP_ID,
  privateKey: githubPrivateKey()
});

export type InstallationOctokit = Awaited<ReturnType<typeof githubApp.getInstallationOctokit>>;

export async function installationOctokit(installationId: number) {
  return githubApp.getInstallationOctokit(installationId);
}
