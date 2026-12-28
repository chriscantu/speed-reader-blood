#!/usr/bin/env bun

// Times Blood's compiler on the reading engine and prints a row for docs/blood-port/log.md.
// Works on a temporary copy, so the real source and the normal cache are never touched.

import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ENGINE_DIR = resolve(import.meta.dir, "../blood/engine");
const RUNS = 5;
const CHECK = ["check"];
const BUILD = ["build", "reading_engine", "--target", "wasm32-unknown-unknown", "--emit", "cdylib", "-o", "engine.wasm"];

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith(".blood") && name !== "package.blood" && !name.endsWith("_tests.blood"))
    .sort()
    .map((name) => join(dir, name));
}

function copyEngine(workDir: string, name: string): string {
  const engine = join(workDir, name);
  cpSync(ENGINE_DIR, engine, { recursive: true });
  return engine;
}

function timeBlood(args: string[], engine: string, cacheDir: string): number {
  const start = performance.now();
  execFileSync("blood", args, { cwd: engine, env: { ...process.env, BLOOD_CACHE_DIR: cacheDir }, stdio: "pipe" });
  return (performance.now() - start) / 1000;
}

function measureEmptyCache(args: string[], workDir: string): number[] {
  return Array.from({ length: RUNS }, () => {
    const runDir = mkdtempSync(join(workDir, "empty-"));
    return timeBlood(args, copyEngine(runDir, "engine"), join(runDir, "cache"));
  });
}

// Exported, so each new value changes the compiled output. The compiler can skip unused functions.
function writeProbe(engine: string, value: number): void {
  const source = `namespace reading_engine\n\n@export("timing_probe")\npub fn timing_probe() -> u32 { ${value} }\n`;
  writeFileSync(join(engine, "timing_probe.blood"), source);
}

function allowProbeExport(engine: string): void {
  const packageFile = join(engine, "package.blood");
  const source = readFileSync(packageFile, "utf-8");
  const patched = source.replace("symbols: [", 'symbols: ["timing_probe", ');
  if (patched === source) throw new Error("package.blood has no ffi symbols list to extend");
  writeFileSync(packageFile, patched);
}

function measureAfterChange(args: string[], workDir: string): number[] {
  const runDir = mkdtempSync(join(workDir, "change-"));
  const engine = copyEngine(runDir, "engine");
  const cacheDir = join(runDir, "cache");
  allowProbeExport(engine);
  writeProbe(engine, 0);
  timeBlood(args, engine, cacheDir);
  return Array.from({ length: RUNS }, (_, run) => {
    writeProbe(engine, run + 1);
    return timeBlood(args, engine, cacheDir);
  });
}

function formatTiming(seconds: number[]): string {
  return `${median(seconds).toFixed(2)} (slowest ${Math.max(...seconds).toFixed(2)})`;
}

function main(): void {
  const workDir = mkdtempSync(join(tmpdir(), "blood-build-times-"));
  try {
    const lineCount = sourceFiles(ENGINE_DIR)
      .reduce((total, file) => total + readFileSync(file, "utf-8").trimEnd().split("\n").length, 0);
    const timings = [CHECK, BUILD]
      .flatMap((args) => [measureEmptyCache(args, workDir), measureAfterChange(args, workDir)])
      .map(formatTiming);
    console.log(`| ${lineCount} | ${timings.join(" | ")} |`);
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

if (import.meta.main) main();
