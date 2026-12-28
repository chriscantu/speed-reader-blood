#!/usr/bin/env bun

// Compares how long the original JavaScript and the Blood engine take to open an article of
// 50,000 words, which splits, groups and prepares all of its text.

import { statSync } from "node:fs";
import { join, resolve } from "node:path";
import { median } from "./measure-blood-build.ts";

const REPO_ROOT = resolve(import.meta.dir, "..");
const ENGINES = {
  "Original JavaScript": "SpeedReader/SpeedReaderExtension/Resources/rsvp/state-machine.js",
  Blood: "blood/web/state-machine.js",
};
const WORD_COUNT = 50_000;
const WORDS_PER_SENTENCE = 12;
const WARM_UP_RUNS = 5;
const TIMED_RUNS = 30;

const article = Array.from({ length: WORD_COUNT }, (_, i) =>
  i % WORDS_PER_SENTENCE === WORDS_PER_SENTENCE - 1 ? "sentence." : `word${i % 1000}`).join(" ");

async function timeOpening(modulePath: string): Promise<number[]> {
  const { RSVPStateMachine } = await import(join(REPO_ROOT, modulePath));
  const machine = new RSVPStateMachine();
  const timeOnce = (): number => {
    const start = performance.now();
    machine.init(article, { chunkSize: 1 });
    return performance.now() - start;
  };
  Array.from({ length: WARM_UP_RUNS }, timeOnce);
  return Array.from({ length: TIMED_RUNS }, timeOnce);
}

for (const [name, modulePath] of Object.entries(ENGINES)) {
  const timings = await timeOpening(modulePath);
  console.log(`${name}: median ${median(timings).toFixed(1)} ms, slowest ${Math.max(...timings).toFixed(1)} ms`);
}
console.log(`engine.wasm: ${statSync(join(REPO_ROOT, "blood/web/engine.wasm")).size} bytes`);
