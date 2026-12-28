#!/usr/bin/env bun

// Builds a renamed copy of SpeedReader for the Blood port experiment, either with the original
// JavaScript engine and Swift window (baseline) or with the Blood engine and window. The copy has its
// own bundle ID and settings store, so testing can't touch the user's installed SpeedReader.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";

const REPO_ROOT = resolve(import.meta.dir, "..");
const OUTPUT_DIR = join(REPO_ROOT, "build/blood-app");
const BLOOD_WEB_DIR = join(REPO_ROOT, "blood/web");
const ENGINE_FILE = "engine.wasm";
const BLOOD_WINDOW = join(REPO_ROOT, "build/blood-window/SpeedReader");

const TEAM_ID = "4AKSB2RDBU";
const ORIGINAL_BUNDLE_ID = "com.chriscantu.SpeedReader";
const ORIGINAL_APP_GROUP = "group.com.speedreader.shared";
const LEFTOVER_IDENTIFIER = /com\.chriscantu\.SpeedReader(?!Baseline|Blood)|group\.com\.speedreader\.shared/;
const RENAMED_FILE_TYPES = new Set([".swift", ".js", ".entitlements", ".pbxproj"]);

const VARIANTS = {
  baseline: { bundleId: `${ORIGINAL_BUNDLE_ID}Baseline`, displayName: "SpeedReader Baseline" },
  blood: { bundleId: `${ORIGINAL_BUNDLE_ID}Blood`, displayName: "SpeedReader Blood" },
} as const;

export type Variant = keyof typeof VARIANTS;

interface Manifest {
  name: string;
  web_accessible_resources: { resources: string[]; matches: string[] }[];
}

export function renameIdentifiers(text: string, variant: Variant): string {
  const { bundleId } = VARIANTS[variant];
  return text
    .replaceAll(ORIGINAL_BUNDLE_ID, bundleId)
    // A group that starts with the team ID needs no provisioning profile on macOS.
    .replaceAll(ORIGINAL_APP_GROUP, `${TEAM_ID}.${bundleId}`);
}

export function patchManifest(manifest: Manifest, variant: Variant, addedFiles: string[]): Manifest {
  const [pageFiles, ...otherEntries] = manifest.web_accessible_resources;
  const resources = [...new Set([...pageFiles.resources, ...addedFiles])];
  return {
    ...manifest,
    name: VARIANTS[variant].displayName,
    web_accessible_resources: [{ ...pageFiles, resources }, ...otherEntries],
  };
}

function run(command: string, args: string[]): string {
  try {
    return execFileSync(command, args, { encoding: "utf-8", stdio: "pipe", maxBuffer: 256 * 1024 * 1024 });
  } catch (error) {
    const { stdout = "", stderr = "" } = error as { stdout?: string; stderr?: string };
    throw new Error(`${command} ${args.join(" ")} failed:\n${stdout}\n${stderr}`, { cause: error });
  }
}

function copyRenamedSource(variant: Variant): string {
  const sourceDir = join(OUTPUT_DIR, `${variant}-source`);
  rmSync(sourceDir, { recursive: true, force: true });
  cpSync(join(REPO_ROOT, "SpeedReader"), sourceDir, { recursive: true });

  const files = readdirSync(sourceDir, { recursive: true, encoding: "utf-8" })
    .filter((path) => RENAMED_FILE_TYPES.has(extname(path)))
    .map((path) => join(sourceDir, path));
  for (const file of files) {
    const renamed = renameIdentifiers(readFileSync(file, "utf-8"), variant);
    if (LEFTOVER_IDENTIFIER.test(renamed)) {
      throw new Error(`${file} still has an identifier of the real SpeedReader app`);
    }
    writeFileSync(file, renamed);
  }
  return sourceDir;
}

function buildUnsigned(sourceDir: string, variant: Variant): string {
  const derivedData = join(OUTPUT_DIR, `${variant}-derived-data`);
  run("xcodebuild", [
    "build", "-quiet",
    "-project", join(sourceDir, "SpeedReader.xcodeproj"),
    "-scheme", "SpeedReader",
    "-configuration", "Release",
    "-destination", "platform=macOS,arch=arm64",
    "-derivedDataPath", derivedData,
    "CODE_SIGNING_ALLOWED=NO",
    "REGISTER_APP_GROUPS=NO",
  ]);
  return join(derivedData, "Build/Products/Release/SpeedReader.app");
}

function copyBloodEngine(resourcesDir: string): string[] {
  if (!existsSync(join(BLOOD_WEB_DIR, ENGINE_FILE))) {
    throw new Error(`blood/web/${ENGINE_FILE} is missing. Run "make build-blood-engine" first.`);
  }
  const files = readdirSync(BLOOD_WEB_DIR).filter((name) => name.endsWith(".js") || name === ENGINE_FILE);
  for (const name of files) {
    cpSync(join(BLOOD_WEB_DIR, name), join(resourcesDir, name));
  }
  return files;
}

export function installWindow(app: string, binary: string): void {
  if (!existsSync(binary)) {
    throw new Error(`${binary} is missing. Run "make build-blood-window" first.`);
  }
  const program = join(app, "Contents/MacOS/SpeedReader");
  // macOS can kill a signed program that was overwritten in place, so swap in a new file.
  cpSync(binary, `${program}.new`);
  renameSync(`${program}.new`, program);
}

function findSigningIdentity(): string {
  const identities = run("security", ["find-identity", "-v", "-p", "codesigning"]).split("\n");
  const usable = identities.find((line) => line.includes("Apple Development") && !line.includes("REVOKED"));
  const hash = usable?.match(/[0-9A-F]{40}/)?.[0];
  if (!hash) throw new Error("No valid Apple Development signing certificate found");
  return hash;
}

function sign(bundle: string, entitlements: string, identity: string): void {
  run("codesign", ["--force", "--sign", identity, "--timestamp=none", "--entitlements", entitlements, bundle]);
}

function signApp(app: string, sourceDir: string, identity: string): void {
  sign(app, join(sourceDir, "SpeedReader/SpeedReader.entitlements"), identity);
  run("codesign", ["--verify", "--deep", "--strict", app]);
}

/** Swaps the window in an app that's already built, which skips the slow Xcode build. */
function replaceWindow(): string {
  const app = join(OUTPUT_DIR, `${VARIANTS.blood.displayName}.app`);
  if (!existsSync(app)) throw new Error(`${app} is missing. Build it without --window-only first.`);
  installWindow(app, BLOOD_WINDOW);
  signApp(app, join(OUTPUT_DIR, "blood-source"), findSigningIdentity());
  return app;
}

export function assembleApp(builtApp: string, sourceDir: string, variant: Variant): string {
  const { displayName } = VARIANTS[variant];
  const app = join(OUTPUT_DIR, `${displayName}.app`);
  rmSync(app, { recursive: true, force: true });
  cpSync(builtApp, app, { recursive: true, verbatimSymlinks: true });
  // The menu bar uses CFBundleName. Without both, the copy looks like the installed app.
  for (const key of ["CFBundleName", "CFBundleDisplayName"]) {
    run("plutil", ["-replace", key, "-string", displayName, join(app, "Contents/Info.plist")]);
  }

  const extension = join(app, "Contents/PlugIns/SpeedReaderExtension.appex");
  const resourcesDir = join(extension, "Contents/Resources");
  const addedFiles = variant === "blood" ? copyBloodEngine(resourcesDir) : [];
  const manifestPath = join(resourcesDir, "manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf-8")) as Manifest;
  writeFileSync(manifestPath, JSON.stringify(patchManifest(manifest, variant, addedFiles), null, 2));

  if (variant === "blood") installWindow(app, BLOOD_WINDOW);

  const identity = findSigningIdentity();
  sign(extension, join(sourceDir, "SpeedReaderExtension/SpeedReaderExtension.entitlements"), identity);
  signApp(app, sourceDir, identity);
  return app;
}

/** Returns null if the arguments aren't valid. */
export function parseArguments(args: string[]): { variant: Variant; windowOnly: boolean } | null {
  const [variant, option, ...extra] = args;
  if (extra.length > 0 || (variant !== "baseline" && variant !== "blood")) return null;
  if (option === undefined) return { variant, windowOnly: false };
  return variant === "blood" && option === "--window-only" ? { variant, windowOnly: true } : null;
}

function main(): void {
  const options = parseArguments(process.argv.slice(2));
  if (!options) {
    console.error("Usage: bun run scripts/build-blood-app.ts <baseline|blood> (blood also takes --window-only)");
    process.exit(1);
  }
  const { variant, windowOnly } = options;
  if (windowOnly) {
    console.log(`Updated the window in ${replaceWindow()}`);
    return;
  }
  const sourceDir = copyRenamedSource(variant);
  const builtApp = buildUnsigned(sourceDir, variant);
  const app = assembleApp(builtApp, sourceDir, variant);
  // Safari can list every copy of the extension it finds, so keep only the finished app.
  rmSync(dirname(builtApp), { recursive: true, force: true });
  console.log(`Built ${app}`);
}

if (import.meta.main) main();
