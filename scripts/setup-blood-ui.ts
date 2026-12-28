#!/usr/bin/env bun

// Prepares the folder that the Blood app window is built in. Blood's UI library comes from the
// compiler's Git repository, because Blood's own package downloader needs /tmp, which the AI's
// sandbox blocks. The app is copied beside it, because Blood refuses linked workspace folders.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const REPO_ROOT = resolve(import.meta.dir, "..");
const UI_SOURCE = join(REPO_ROOT, "build/blood-src");
const WORKSPACE = join(REPO_ROOT, "build/blood-workspace");
const APP_SOURCE = join(REPO_ROOT, "blood/app");

const BLOOD_REPOSITORY = "https://github.com/anomalyco/blood.git";
const BLOOD_TAG = "v0.0.25";
export const BLOOD_COMMIT = "427981f4d5a53da52eaa1f70b75170bd23c2de46";

function runGit(args: string[]): string {
  return execFileSync("git", args, { encoding: "utf-8" }).trim();
}

export function downloadUiSource(source: string, git: (args: string[]) => string): void {
  if (!existsSync(source)) {
    git(["clone", "--quiet", "--depth", "1", "--branch", BLOOD_TAG, BLOOD_REPOSITORY, source]);
  }
  const commit = git(["-C", source, "rev-parse", "HEAD"]);
  if (commit !== BLOOD_COMMIT) {
    throw new Error(`${source} is at ${commit}, not ${BLOOD_COMMIT}. Delete it and run this again.`);
  }
}

export function assembleWorkspace(uiSource: string, appSource: string, workspace: string): void {
  const library = join(workspace, "pkg");
  // The library never changes for a pinned commit, so copying it once keeps rebuilds fast.
  if (!existsSync(library)) {
    cpSync(join(uiSource, "pkg"), library, { recursive: true });
  }
  const app = join(workspace, "apps/speedreader");
  rmSync(app, { recursive: true, force: true });
  mkdirSync(app, { recursive: true });
  cpSync(appSource, app, { recursive: true });
  writeFileSync(join(workspace, "workspace.blood"), 'Workspace { members: ["pkg/**", "apps/*"] }\n');
}

if (import.meta.main) {
  downloadUiSource(UI_SOURCE, runGit);
  assembleWorkspace(UI_SOURCE, APP_SOURCE, WORKSPACE);
}
