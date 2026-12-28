# Blood Reading Engine Implementation Plan (stage 1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run SpeedReader's reading engine in Blood inside Safari, with the original JavaScript tests unmodified, and log how the AI-driven port goes.

**Architecture:** Blood exports pure functions compiled to one WebAssembly file. JavaScript owns the memory: it allocates flat word, chunk and playback records and passes them in, so Blood keeps no hidden state. Wrappers with the original filenames give the overlay and tests the interface they already use.

**Tech Stack:** Blood 0.0.25, WebAssembly (`wasm32-unknown-unknown`, needs `wasm-ld`), JavaScript ES2022, Bun, TypeScript for scripts, Xcode 27.

**Spec:** [docs/superpowers/specs/2026-12-28-blood-port-design.md](../superpowers/specs/2026-12-28-blood-port-design.md)

## Global Constraints

- Don't edit anything under `SpeedReader/` or any existing file in `tests/js/` or `tests/regression/`.
- Blood is pinned: `toolchain: "0.0.25"`.
- Text crosses as UTF-16 units. Blood returns positions; the wrapper cuts the original string.
- Reproduce original bugs. New ones go in `docs/blood-port/original-app-bugs.md`.
- A failed load or a Blood crash throws. Never fall back to the JavaScript engine.
- Never use the real app's bundle ID or its `group.com.speedreader.shared` settings store.
- Built files aren't committed.
- Before committing a module, add its row to `docs/blood-port/log.md` using the spec's counting rules. Count rounds as they happen. Also add its rows for compile and build times (`bun run scripts/measure-blood-build.ts`) and for bugs found by stage.
- Number formulas use `f64` in the original's order of operations, so rounding matches.
- Before writing Blood, read `blood guide language`, `blood guide ffi` and `blood guide traps`.

## Review Focus

1. **Unusual spaces** (non-breaking, zero-width U+FEFF, line separator): words split exactly as in JavaScript. Task 3.
2. **Emoji and broken half-characters:** same split as the original, no crash. Tasks 2 and 3.
3. **A long article that grows WebAssembly memory:** results stay correct after the old memory views go stale. Task 6.
4. **Opening many articles on one page:** memory use levels off. Task 6.
5. **Missing or broken `engine.wasm`:** the import fails with a clear error. Task 2.

## File Structure

| Path | Role |
|---|---|
| `blood/engine/package.blood` | Package `reading_engine`; lists every exported name under `ffi.symbols` |
| `blood/engine/{focus,words,chunks,limits,playback}.blood` | One file per original module, all in `namespace reading_engine` |
| `blood/engine/*_tests.blood` | Blood tests beside each file |
| `blood/web/engine-loader.js` | Loads the engine, manages its memory, marks the page |
| `blood/web/{focus-point,word-processor,chunk-builder,settings-defaults,state-machine}.js` | Wrappers |
| `blood/web/engine.wasm` | Built; ignored by Git |
| `tests/blood/redirect.js` | Points the original paths at the wrappers |
| `tests/blood/redirect-proof.test.js` | Fails if a path wasn't redirected |
| `tests/blood/comparison.test.js` | Original and Blood must agree |
| `tests/blood/safari-engine.test.js` | Checks which engine Safari is running |
| `scripts/build-blood-app.ts`, `tests/js/build-blood-app.test.js` | Assembles the test apps |
| `scripts/measure-engine-speed.ts` | Speed comparison |
| `scripts/measure-blood-build.ts` | Compile and build times |

### Shared records

Little-endian, passed by pointer:

| Record | Fields in order | Bytes |
|---|---|---|
| `Word` | `start`, `end`, `sentence_start`, `pause` (all `u32`) | 16 |
| `Chunk` | `first_word`, `last_word` (both `u32`) | 8 |
| `Playback` | `wpm: f64`, `chunk_index`, `is_playing`, `punctuation_pause`, `chunk_size` (all `u32`) | 24 |

`pause` is 0 for none, 1 for `,` `:` `;`, and 2 for a sentence end. Flags are 0 or 1.

---

### Task 1: Separate test app

This comes first because the spec requires proof that a separate settings store works before anything is ported.

**Files:**
- Create: `scripts/build-blood-app.ts`, `tests/js/build-blood-app.test.js`, `tests/blood/safari-engine.test.js`
- Modify: `Makefile`

**Interfaces:**
- Produces: `bun run scripts/build-blood-app.ts baseline|blood`, writing `build/blood-app/SpeedReader Baseline.app` or `build/blood-app/SpeedReader Blood.app`
- Produces: `renameIdentifiers(text: string, variant: Variant): string` and `patchManifest(manifest: object, variant: Variant, addedFiles: string[]): object`, where `type Variant = 'baseline' | 'blood'`

| | Baseline | Blood |
|---|---|---|
| Bundle ID prefix | `com.chriscantu.SpeedReaderBaseline` | `com.chriscantu.SpeedReaderBlood` |
| Settings store | `4AKSB2RDBU.com.chriscantu.SpeedReaderBaseline` | `4AKSB2RDBU.com.chriscantu.SpeedReaderBlood` |
| Name in Safari | `SpeedReader Baseline` | `SpeedReader Blood` |

- [ ] **Step 1: Write the failing tests** in `tests/js/build-blood-app.test.js`

```js
it('renames the app and extension IDs', () => {
  assert.strictEqual(renameIdentifiers('com.chriscantu.SpeedReader.SpeedReaderExtension', 'blood'),
    'com.chriscantu.SpeedReaderBlood.SpeedReaderExtension');
});
it('never leaves the real settings store', () => {
  assert.strictEqual(renameIdentifiers('group.com.speedreader.shared', 'baseline'),
    '4AKSB2RDBU.com.chriscantu.SpeedReaderBaseline');
});
it('names the extension and lists added files without changing its input', () => {
  const manifest = { name: 'SpeedReader', web_accessible_resources: [{ resources: ['overlay.js'], matches: ['<all_urls>'] }] };
  const patched = patchManifest(manifest, 'blood', ['engine-loader.js', 'engine.wasm']);
  assert.strictEqual(patched.name, 'SpeedReader Blood');
  assert.deepStrictEqual(patched.web_accessible_resources[0].resources, ['overlay.js', 'engine-loader.js', 'engine.wasm']);
  assert.strictEqual(manifest.name, 'SpeedReader');
});
```

- [ ] **Step 2: Run** `bun test tests/js/build-blood-app.test.js`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement the script.** In order:
  1. Copy `SpeedReader/` to `build/blood-app/<variant>-source/` and rename identifiers in its `.swift`, `.js`, `.entitlements` and `.pbxproj` files.
  2. Stop with an error if either original identifier remains. Check for `com.chriscantu.SpeedReader` followed by anything except `Baseline` or `Blood`.
  3. Run `xcodebuild build -scheme SpeedReader -configuration Release -destination 'platform=macOS,arch=arm64'` with `-derivedDataPath` in the build folder, `CODE_SIGNING_ALLOWED=NO` and `REGISTER_APP_GROUPS=NO`.
  4. Copy the built app to its final name, set `CFBundleDisplayName`, and patch the extension's `manifest.json`.
  5. For `blood`, copy every `.js` file in `blood/web/` plus `engine.wasm` over the extension's flat `Resources` folder. Stop if `engine.wasm` is missing.
  6. Sign the extension, then the app, with the first valid `Apple Development` identity and the renamed entitlements files. Then run `codesign --verify --deep --strict`.

  Any failed command stops the script and prints that command's output. Guard the entry point with `import.meta.main`, so tests can import the functions.

- [ ] **Step 4: Run** `bun test tests/js/build-blood-app.test.js`. Expected: 3 pass.

- [ ] **Step 5: Write `tests/blood/safari-engine.test.js`.** It uses the helpers in `tests/regression/helpers.js`: `setupTestPage()`, `ensureOverlayOpen()`, then reads `data-speedreader-engine` from the page's root element.

```js
const expected = process.env.EXPECT_ENGINE; // 'blood' or 'javascript'
assert.ok(['blood', 'javascript'].includes(expected), 'Set EXPECT_ENGINE to blood or javascript');
assert.strictEqual(marker, expected === 'blood' ? 'blood' : '');
```

- [ ] **Step 6: Add Makefile targets** `test-regression-blood` and `test-regression-baseline`. Each sets `EXPECT_ENGINE`, runs `safari-engine.test.js`, and runs `tests/regression/*.test.js` only if that passes.

- [ ] **Step 7: USER CHECK.** The sandbox blocks Xcode and Safari. The user runs:

```fish
bun run scripts/build-blood-app.ts baseline
open "build/blood-app/SpeedReader Baseline.app"
```

  Then the user:
  1. Turns **off** the installed SpeedReader in Safari > Settings > Extensions, turns on **SpeedReader Baseline**, and allows it on all websites.
  2. Changes the speed in the Baseline app, opens the reader on a page, and checks that it shows the new speed. This proves the separate settings store works.
  3. Runs `make test-regression-baseline`.

  Save the pass and fail list in the log as the baseline. **If the speed doesn't carry over, stop and ask the user.**

- [ ] **Step 8: Commit** `feat: build a separate test app for the Blood port`

---

### Task 2: Engine loading and focus letter

**Files:**
- Create: `scripts/measure-blood-build.ts`, `blood/engine/package.blood`, `blood/engine/focus.blood`, `blood/engine/focus_tests.blood`, `blood/web/engine-loader.js`, `blood/web/focus-point.js`, `tests/blood/redirect.js`, `tests/blood/redirect-proof.test.js`, `tests/blood/comparison.test.js`, `tests/blood/engine-loader.test.js`
- Modify: `Makefile`, `.gitignore`, `eslint.config.js`, `STRUCTURE.md`

**Interfaces:**
- Produces (Blood): `focus_index(word: [u16]) -> u32`
- Produces (`engine-loader.js`):
  - `engine`: the WebAssembly exports, ready when the import finishes
  - `loadEngine(url: URL): Promise<exports>`
  - `allocate(byteCount: number): number`: returns 0 for 0 bytes; throws if Blood can't allocate
  - `release(pointer: number, byteCount: number): void`: ignores pointer 0
  - `withText(text: string, use: (pointer: number, length: number) => T): T`: frees the copy afterwards
- Produces (`ported-modules.js`): `REDIRECTED_MODULES`, the wrapper names ported so far. Tasks 3 to 6 each add theirs.

- [ ] **Step 1: Write the Blood tests** in `focus_tests.blood`: `cat` gives 0, `hello,` gives 1, `knowledge` gives 2, an empty word gives 0, and `...` gives 0.

- [ ] **Step 2: Write the JavaScript tests.**

  `redirect-proof.test.js`: for each name in `REDIRECTED_MODULES`, import the original path and the `blood/web/` path, then assert that both have the same export names and that every exported function is the same object (`===`).

  `engine-loader.test.js`:

```js
await assert.rejects(loadEngine(new URL('./no-such-file.wasm', import.meta.url)), /engine/i);
```

  `comparison.test.js` runs without the redirect and imports both versions by path. It uses a seeded random generator (seed 494) and an alphabet that includes `😀`, `👍🏽`, a lone `\ud83d`, `e\u0301`, `漢`, `”`, `’`, `«»`, `()[]`, `.,!?;:`, and the spaces U+00A0, U+FEFF, U+2028 and U+3000. For 20,000 random words, `calculateFocusPoint` and `splitWordAtFocus` must be deeply equal in both versions. A failure prints the input as JSON.

- [ ] **Step 3: Add the Makefile targets and run them.** `make test-blood` must fail at this point.

```make
build-blood-engine:
	cd blood/engine && blood build reading_engine --target wasm32-unknown-unknown --emit cdylib -o ../web/engine.wasm

test-blood: build-blood-engine
	cd blood/engine && blood test
	bun test --preload ./tests/blood/redirect.js $(BLOOD_PORTED_TESTS) tests/blood/redirect-proof.test.js
	bun test tests/blood/comparison.test.js tests/blood/engine-loader.test.js
```

  `BLOOD_PORTED_TESTS` lists the original test files ported so far, starting with `tests/js/focus-point.test.js`.

- [ ] **Step 4: Implement `focus.blood`.** Strip trailing `.,!?;:`, return 0 for 3 units or fewer, otherwise `floor(length * 0.3)` in `f64`.

- [ ] **Step 5: Implement `engine-loader.js`.**
  - Top-level `await loadEngine(new URL('./engine.wasm', import.meta.url))`.
  - Call `__wasm_call_ctors()` once if it's exported.
  - Any failure throws an `Error` that starts with `Could not load the Blood reading engine` and has the original error as its `cause`.
  - After loading, set `data-speedreader-engine="blood"` on the root element if `document` exists.
  - Create memory views at each use and never store them, because they go stale when memory grows.

- [ ] **Step 6: Implement `focus-point.js` and `redirect.js`.** The redirect uses Bun's `plugin` with `build.onLoad` on `/Resources\/rsvp\/(<names>)\.js$/`, returning `export * from '<absolute wrapper path>'`.

- [ ] **Step 7: Run** `make test-blood` and `npx eslint .`. Expected: 13 of 13 original tests pass, the comparison and loader tests pass, and there are no lint errors.

- [ ] **Step 8: Finish the setup.** Ignore `blood/web/engine.wasm`, lint `blood/web/**/*.js` with the browser globals, and add the new paths to `STRUCTURE.md`.

- [ ] **Step 9: Write `scripts/measure-blood-build.ts`.** It copies `blood/engine` to a temporary folder and never touches the real one. For each of the four timings in the log it does 5 runs and prints the median, slowest and line count as a table row. "Empty" uses a new `BLOOD_CACHE_DIR` for each run. "Change" edits one line of an exported function before each run, so the compiled output changes. A failed command stops the script.

- [ ] **Step 10: USER CHECK.** This proves that top-level `await` works in Safari before more code relies on it.

```fish
make build-blood-engine
bun run scripts/build-blood-app.ts blood
open "build/blood-app/SpeedReader Blood.app"
```

  The user turns off SpeedReader Baseline in Safari, turns on **SpeedReader Blood**, and runs `make test-regression-blood`. The results must match the baseline. If the reader doesn't load, use the spec's fallback: load the engine in a changed copy of `content.js` before it imports the overlay.

- [ ] **Step 11: Log and commit** `feat: run the focus letter in Blood`

---

### Task 3: Word splitting and delays

**Files:**
- Create: `blood/engine/words.blood`, `blood/engine/words_tests.blood`, `blood/web/word-processor.js`
- Modify: `blood/engine/package.blood`, `tests/blood/ported-modules.js`, `tests/blood/comparison.test.js`, `Makefile`

**Interfaces:**
- Produces (Blood):
  - `pub struct Word` as in Shared records
  - `split_words(text: [u16], mut words: [Word]) -> u32`: returns the word count. The caller provides room for `ceil(text.length / 2)` words.
  - `word_delay(word: [u16], base_delay: f64) -> f64`
  - `wpm_to_delay(wpm: f64) -> f64`
  - `pause_delay(pause: u32, base_delay: f64) -> f64` (internal, used by Task 6)
- Produces (wrapper): `processText`, `calculateDelay` and `wpmToDelay` as in the original, plus `readWords(text, wordsPointer, count)`, which returns the original's word objects

- [ ] **Step 1: Write the Blood tests:** `one two` gives 2 words; words separated by U+00A0 split; `done."` and `end.[10]"` have pause 2; `done.”` has pause 0 (original bug 6); `hello,` has pause 1; `hello,"` has pause 0 (original bug 7); the word after `end.` has `sentence_start` 1.

- [ ] **Step 2: Extend the comparison test:** 2,000 random texts of up to 200 characters through `processText`, and 20,000 random words through `calculateDelay` with bases 100 and 240. Results must be deeply equal. Move `word-processor` and its test file into the ported lists. Run `make test-blood`. Expected: FAIL.

- [ ] **Step 3: Implement `words.blood` and the wrapper.**
  - Spaces are JavaScript's `\s`: U+0009 to U+000D, U+0020, U+00A0, U+1680, U+2000 to U+200A, U+2028, U+2029, U+202F, U+205F, U+3000, U+FEFF.
  - A word ends a sentence if, after some `.`, `!` or `?`, the rest of the word is only closing marks `"'»)}]` or complete `[...]` and `(...)` groups. Each group ends at its first matching bracket. From a given `.`, `!` or `?`, one forward scan decides, because each character has only one possible meaning.
  - Delays: pause 2 is `round(base * 1.5)`, pause 1 is `round(base * 1.2)`, and pause 0 is the base unchanged.
  - The wrapper returns `[]` or the base delay for null and empty input, as the original does.

- [ ] **Step 4: Run** `make test-blood`. Expected: 47 of 47 original tests pass.

- [ ] **Step 5: Log and commit** `feat: split words in Blood`

---

### Task 4: Chunks

**Files:**
- Create: `blood/engine/chunks.blood`, `blood/engine/chunks_tests.blood`, `blood/web/chunk-builder.js`
- Modify: the same lists as Task 3

**Interfaces:**
- Consumes: `Word`
- Produces (Blood): `pub struct Chunk`; `build_chunks(words: [Word], chunk_size: u32, mut chunks: [Chunk]) -> u32`. The caller provides room for one chunk per word.
- Produces (wrapper): `buildChunks(words, chunkSize)` as in the original, plus `readChunks(words, chunksPointer, count)`

- [ ] **Step 1: Write the Blood tests:** no words gives 0 chunks; 3 words at size 2 gives chunks 0–1 and 2–2; a chunk never crosses a word with `sentence_start` 1.
- [ ] **Step 2: Extend the comparison test:** the random texts at sizes 1, 2 and 3 must be deeply equal, and `chunks[i].words[0]` must be the same object as in the `words` array. Run `make test-blood`. Expected: FAIL.
- [ ] **Step 3: Implement both files.** The public wrapper writes only the `sentence_start` flags into temporary records, then frees them. `startIndex` and `endIndex` come from the word objects' own `index`.
- [ ] **Step 4: Run** `make test-blood`. Expected: 57 of 57 original tests pass.
- [ ] **Step 5: Log and commit** `feat: group words into chunks in Blood`

---

### Task 5: Number limits

**Files:**
- Create: `blood/engine/limits.blood`, `blood/engine/limits_tests.blood`, `blood/web/settings-defaults.js`
- Modify: the same lists as Task 3

**Interfaces:**
- Produces (Blood): `clamp_wpm`, `clamp_font_size`, `clamp_chunk_size`, each `(value: f64) -> f64`; and one no-argument function returning `f64` for each number constant in the original file: `wpm_min`, `wpm_max`, `wpm_default`, `font_size_min`, `font_size_max`, `font_size_default`, `font_size_step`, `chunk_size_min`, `chunk_size_max`, `chunk_size_default`
- Produces (wrapper): every export of the original `settings-defaults.js`, with the same names

- [ ] **Step 1: Write the Blood tests:** 50 gives 100, 999 gives 600, 250.5 stays 250.5, not-a-number gives the default, and chunk size 1.5 gives 2.
- [ ] **Step 2: Extend the comparison test:** every export that isn't a function must be deeply equal. Each clamp must agree on `undefined`, `null`, `'300'`, `NaN`, `Infinity`, `-Infinity`, `-1`, `0`, `0.5`, `2.5`, `250.5` and `1e9`. Run `make test-blood`. Expected: FAIL.
- [ ] **Step 3: Implement both files.** The wrapper passes `NaN` for anything that isn't a number, and Blood returns the default for `NaN`. Names of papers, fonts and alignments stay in the wrapper.
- [ ] **Step 4: Run** `make test-blood`. Expected: 86 of 86 original tests pass.
- [ ] **Step 5: Log and commit** `feat: keep number limits in Blood`

---

### Task 6: Playback state machine

**Files:**
- Create: `blood/engine/playback.blood`, `blood/engine/playback_tests.blood`, `blood/web/state-machine.js`
- Modify: the same lists as Task 3

**Interfaces:**
- Consumes: `Word`, `Chunk`, `split_words`, `build_chunks`, `pause_delay`, `wpm_to_delay`, `clamp_wpm`, `readWords`, `readChunks`, `splitWordAtFocus`
- Produces (Blood), with `p` short for `playback: Playback`, `w` for `words: [Word]` and `c` for `chunks: [Chunk]`:

| Function | Returns |
|---|---|
| `play(mut p, c)` | nothing; restarts from 0 if at the end |
| `tick(mut p, w, c) -> f64` | the delay, or -1 if there was nothing to play |
| `previous_sentence(mut p, w, c)`, `next_sentence(mut p, w, c)` | nothing; both pause first |
| `seek_to(mut p, w, c, word_index: f64) -> u32` | 1 if found, 0 if it fell back to the last chunk |
| `current_word_index(p, w, c) -> u32` | the word count when past the end |
| `seconds_elapsed(p, w, c) -> f64`, `seconds_remaining(p, w, c) -> f64` | rounded up |
| `progress_percent(p, w, c) -> f64` | 0 to 100 |
| `context_range(p, w, c, mut range: [u32]) -> u32` | 0 past the end; otherwise 1, with `range` holding sentence start, sentence end (not included), highlight start and highlight end |

- Produces (wrapper): `RSVPStateMachine` with every method and field of the original

- [ ] **Step 1: Write the Blood tests:** a tick at 250 wpm returns 240; a tick on `end.` returns 360; the last tick clears `is_playing`; a tick while paused returns -1; previous and next sentence on an empty article leave `chunk_index` at 0 without a crash; seeking to -5 and to 1e9 lands on the first and last chunk.

- [ ] **Step 2: Extend the comparison test** with three tests.

  1. **Same behavior:** 300 random articles, each with 200 random actions from `play`, `pause`, `togglePlayPause`, `tick`, `prevSentence`, `nextSentence`, `seekTo` (including -1, 2.5 and past the end), `adjustWpm`, `rebuildChunks`, and direct writes to `chunkIndex` (up to and including `chunks.length`), `wpm`, `isPlaying` and `punctuationPause`. After each action, compare its return value, `chunkIndex`, `isPlaying`, `wpm`, `chunkSize`, `currentIndex`, `timeElapsed()`, `timeRemaining()`, `progress()`, `currentDisplay()` and `contextSentence()`. Compare `words` and `chunks` after `init` and `rebuildChunks`. A failure prints the text and the actions so far.
  2. **Memory growth:** one machine opens a 200,000-word article, and a second machine created before it must still return the same results as the original.
  3. **Memory levels off:** open a 50,000-word article 5 times, record `engine.memory.buffer.byteLength`, open it 50 more times, and assert that the size hasn't changed.

  Run `make test-blood`. Expected: FAIL.

- [ ] **Step 3: Implement `playback.blood`.** Keep the original's order: `delay = wpm_to_delay(wpm) * words_in_chunk`, then the last word's pause rule if `punctuation_pause` is on.

- [ ] **Step 4: Implement `state-machine.js`.**
  - `chunkIndex`, `chunkSize`, `wpm`, `isPlaying` and `punctuationPause` are getters and setters over the `Playback` record.
  - `init` and `rebuildChunks` rebuild the cached `words` and `chunks`. `tick` must not copy text.
  - `init` releases the previous article's records. Temporary buffers are released in `finally`.
  - Build return objects with the same keys as the original: `{ done: true }`, `{ done: true, delay }` or `{ delay }`. The original's `tick` and `contextSentence` leave keys out; don't set them to `undefined`.
  - `seekTo` ignores non-integers after pausing, and logs the original's warning when `seek_to` returns 0.

- [ ] **Step 5: Run** `make test-blood`. Expected: 167 of 167 original tests pass, and the comparison finds no differences. The comparison should finish in under a minute.

- [ ] **Step 6: Log and commit** `feat: run playback in Blood`

---

### Task 7: Speed, Safari and wrap-up

**Files:**
- Create: `scripts/measure-engine-speed.ts`
- Modify: `docs/blood-port/log.md`, `docs/blood-port/original-app-bugs.md`

- [ ] **Step 1: Write the speed script.** It builds a fixed 50,000-word article, times `init` 30 times in each engine after 5 warm-up runs, and prints the median and slowest for each, plus the size of `engine.wasm`.
- [ ] **Step 2: Run** `bun run scripts/measure-engine-speed.ts` and log the result against the 100 ms target. Missing it is a finding, not a blocker.
- [ ] **Step 3: Run everything:** `make test-js`, `make test-blood`, `npx eslint .` and `cd blood/engine && blood lint`. Expected: all pass, and `git diff main --stat -- SpeedReader tests/js tests/regression` shows only the new `tests/js/build-blood-app.test.js`.
- [ ] **Step 4: USER CHECK.** Rebuild and open the Blood app as in Task 2, then:
  1. Run `make test-regression-blood`. Expected: the same results as the baseline.
  2. Read a real article for a few minutes, using pause, sentence jumps, the slider and 3 words per flash.
- [ ] **Step 5: Commit** `docs: record engine speed and Safari results`

---

### Task 8: Convert the original tests to Blood

Requested by the user as the final step. It runs only after all 167 original tests pass unmodified. The JavaScript tests stay in place, because converted tests are weaker evidence: the AI wrote them.

**Files:**
- Create: `blood/engine/converted_{focus,words,chunks,limits,playback}_tests.blood`, `docs/blood-port/converted-tests.md`
- Modify: `docs/blood-port/log.md`

- [ ] **Step 1: List all 167 original tests** in `converted-tests.md`, each marked "converted" or "can't convert" with the reason. A test can't convert if it checks only the JavaScript wrapper, such as passing `null` or a string where a number belongs.
- [ ] **Step 2: Convert the rest.** Keep each test's name, input and expected values. Don't compute an expected value with engine code.
- [ ] **Step 3: Prove they can fail.** In a temporary copy, break one rule per module (focus fraction, sentence pause, chunk boundary, speed limit, sentence jump). At least one converted test must fail for each.
- [ ] **Step 4: Run** `make test-blood`. Expected: every converted test passes, and the converted and can't-convert counts add up to 167.
- [ ] **Step 5: Write the stage summary** at the top of the log: totals for each column, build times, bugs by stage, the three most costly Blood problems, and what this stage can't tell us.
- [ ] **Step 6: Commit** `test: convert the original engine tests to Blood`, then stop. The user decides whether to start stage 2.
