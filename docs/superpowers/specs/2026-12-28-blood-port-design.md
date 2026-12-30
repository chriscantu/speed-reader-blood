# Blood port experiment: design

**Date:** 2026-12-28
**Status:** Approved 2026-12-28

**Version note, 2026-12-29:** this design was written for Blood 0.0.25, and its results come from that
version. The port now uses Blood 0.0.26, for both the compiler and the UI library.

## What this is and why

Blood is a new programming language that AI models have seen little of. This project ports part of
SpeedReader to Blood with an AI doing the coding, and records how it goes.

- **User:** a solo developer deciding whether Blood is worth using.
- **Problem:** there's no evidence about how well AI-driven development works in Blood.
- **Outcome:** a working port of a real app, and a log good enough to base that decision on.

## Goals

1. Run the reading engine in Blood, inside Safari, with the original JavaScript tests unmodified.
2. Run the macOS settings and onboarding window in Blood, sharing settings with the extension.
3. Log every ported piece as described in [What gets logged](#what-gets-logged).
4. List the bugs found in the original app in
   [`original-app-bugs.md`](../../blood-port/original-app-bugs.md).

## Non-goals

- iOS UI, an App Store release, or replacing the Swift app.
- Moving the overlay's drawing, article extraction, saved reading positions or the Swift extension
  handler to Blood.
- Fixing bugs in the original app. They're listed, and each fix is a separate decision.

## What would make this a failure

- Tests that pass because they were changed to fit the port.
- A log written from memory at the end.
- Blood's problems recorded as the AI's, or the reverse.

## Constraints

- One person can run every check alone.
- Blood is pinned to 0.0.25. It's early pre-alpha with no backward compatibility before 1.0.
- The AI's sandbox can't open apps or control Safari, so the user runs those checks.

## What the prototypes proved

| Question | Answer |
|---|---|
| Does Blood's WebAssembly load in Safari pages? | Yes, on wikipedia.org and on github.com, which has strict security rules |
| Can a Blood app carry the Safari extension? | Yes, signed with a development certificate |
| Can a Blood app share settings with the extension? | Yes, both ways, through the shared settings group |

## Approaches

| Approach | Trade-off |
|---|---|
| A. Port only the small functions | Low risk, but says little about Blood |
| **B. Port the whole engine, then the window (chosen)** | Tests state, memory, text and UI. More data crosses between JavaScript and Blood |
| C. Port the window first | Starts with Blood's weakest area and could stall on settings sync |

The user chose B: the state machine holds the real logic and has the largest JavaScript test file.

## Shape

```mermaid
flowchart TD
    subgraph page[Web page in Safari]
        overlay["Overlay (JavaScript, unchanged)"]
        wrapper["Wrapper (JavaScript, new)"]
        engine["Reading engine (Blood, new)"]
        overlay -- "text, play, seek" --> wrapper
        wrapper -- "word, delay, progress" --> overlay
        wrapper <--> engine
    end
    window["Settings and onboarding (Blood, new)"] <--> storage[("App Group settings")]
    storage <--> handler["Extension handler (Swift, only identifiers change)"]
    handler -- settings --> overlay
```

The original files stay where they are. The Blood version lives beside them:

| Path | Contents |
|---|---|
| `blood/engine/` | Reading engine and its Blood tests |
| `blood/web/` | Wrappers with the same five filenames as the originals, plus the loader |
| `blood/app/` | macOS window (stage 2) |
| `tests/blood/` | Test redirect and the comparison test |
| `scripts/build-blood-app.ts` | Assembles the app |
| `docs/blood-port/` | Log and original-app bugs |

`STRUCTURE.md` gets these entries in the first code commit. Built files aren't committed.

## Stage 1: reading engine

### What moves

| Module | To Blood | Stays in the wrapper |
|---|---|---|
| `focus-point` | All logic | Cutting the strings |
| `word-processor` | Word splitting, sentence detection, delays | Building the word objects |
| `chunk-builder` | Grouping | Building the group objects |
| `settings-defaults` | Number limits and clamping | Names of papers, fonts and alignments; non-number checks |
| `state-machine` | Position, playback, seeking, timing, progress, context range | The class, its fields and the console warning |

### Rules

- **Text crosses as UTF-16 units**, the way JavaScript counts. Results come back as positions, and
  the wrapper cuts the original string. This keeps results identical, including the emoji bug.
- **The wrapper keeps the original interface.** Tests and the overlay set `chunkIndex`, `wpm`,
  `isPlaying` and `punctuationPause` directly, so those writes must reach the engine.
- **`words` and `chunks` are read-only copies**, rebuilt on `init` and `rebuildChunks`. The full
  text must not cross on every tick.
- **Memory:** starting a new article frees the previous one's engine memory.
- **Loading:** WebAssembly loads asynchronously but the original constructor doesn't wait. The
  loader therefore finishes loading before the module does (top-level `await`). The prototype
  didn't cover this, so it's the first thing to check in Safari. If it fails there, the fallback is
  to load the engine in a changed copy of `content.js` before it imports the overlay.
- **Errors:** a failed load or a Blood crash must throw. The existing "Speed Reader failed to load"
  message covers a failed load. No silent fallback to the JavaScript version, because that would
  hide the result.

### How it's tested

1. **Original tests, unmodified.** A test redirect points the five original paths at the wrappers.
   Target: all 167 pass (state machine 81, word processor 34, settings 29, focus point 13, chunk
   builder 10). The redirect must fail loudly if a file wasn't redirected; otherwise the tests could
   pass against the original code.
2. **Comparison test.** Fixed-seed random text and random sequences of actions run through both
   versions, which must agree at every step. The text includes emoji, accents, curly quotes,
   brackets and unusual spaces.
3. **Blood tests** beside the engine code, written first for non-trivial logic.
4. **Speed.** Starting a 50,000-word article is timed in both versions. Target: under
   100 ms, measured in Bun. Missing it is a logged result, not a blocker.
5. **Safari.** The user runs the existing `make test-regression` against the assembled app.

### Assembling the app

`scripts/build-blood-app.ts` copies the Xcode project into an ignored build folder and changes its
identifiers there. It builds that copy, swaps in the wrappers, adds the WebAssembly and loader files
and lists them in the manifest, then signs the result. The Xcode project in the repo isn't changed.

**The test app has its own name, bundle ID and settings store.** An older SpeedReader may be
installed on the same Mac, and sharing its bundle ID would cause two problems:

- Safari could run the installed JavaScript version while we believe we're testing Blood.
- This repo's code replaces the old theme setting with the newer paper setting when it starts, so it
  could permanently change the user's real settings.

The new store uses an App Group that starts with the developer's team ID. macOS should accept that
without extra registration, but this is untested, so it's checked before anything is ported. If it
fails, stop and ask the user. Never fall back to the real store.

**Proof that Blood is running:** the loader sets `data-speedreader-engine="blood"` on the page once
the engine has loaded. The Safari run checks for it first and fails if it's missing.

**Baseline:** the script can also build the same test app with the original JavaScript. Safari
results are compared with that build, not with the installed app.

### Stage 1 is done when

- All 167 original tests pass unmodified against Blood.
- The comparison test finds no differences.
- The Safari regression tests confirm the Blood marker and give the same results as the baseline.
- The speed result is recorded.
- Every module has a log row.
- As the final step, the original tests are converted to Blood. The JavaScript originals stay as the
  stronger evidence, and any test that can't convert is listed with the reason.

**Stop point:** the user reviews the log and decides whether to go on.

## Stage 2: app window

### First, a settings prototype

A throwaway Blood program replaces the main program in the assembled app. It must read a setting
the extension saved, and save one the extension then reads. If this can't be made to work, stage 2
stops and the experiment ends with the engine result.

### What moves

- **Settings:** speed, punctuation pause, words per flash, font, paper, alignment, text size, the
  live preview, the sync warning and the "How to Use in Safari" button.
- **Onboarding:** the enable-extension screen, the four-step walkthrough, replay, and the saved
  phase and step values.
- **Storage rules:** same keys, types, limits, defaults and theme-to-paper migration as
  `SettingsKeys.swift`.

**Left out:** the debug section and crash reporting. Neither tells us more about Blood.

### Accessibility

Blood draws its own controls, so some loss is expected. The port aims for the list below. If Blood
can't do something here, that's logged as a finding and doesn't block the stage.

- Every control has a spoken label and works from the keyboard.
- Each slider has minus and plus buttons, because VoiceOver can't adjust Blood's sliders.
- The user does one VoiceOver pass through every screen. Gaps go in the log.

### Copied as is

- **An open window doesn't refresh.** Like the Swift app, it reads settings when it starts.
- **The sync warning** uses the same check as the Swift app, even though it may rarely fire.

### Where Blood may fall short

Each of these has a fallback, and using it is a log entry:

| Need | Fallback |
|---|---|
| OpenDyslexic, Georgia, Menlo and New York in the preview | Show the system font and name the chosen font |
| Opening Safari's extension settings | Show the written steps |
| Following light and dark mode | Dark only |

### How it's tested

- The 87 Swift unit tests can't run against Blood. Those covering moved behavior are translated,
  and the log says "translated". A translated test is weaker evidence, because the AI wrote it.
- The 14 Swift UI tests are replaced by a manual checklist.
- The user checks that a change made in the window reaches the reader in Safari, and that a text
  size change in the reader appears in the window after it's reopened.

### Stage 2 is done when

- Every translated test passes, and any Swift test not translated is listed with the reason.
- Settings travel both ways between the window and Safari.
- The manual checklist and VoiceOver pass are recorded.

### Getting Blood's UI library

Blood's package downloader needs folders in `/tmp` that the AI's sandbox blocks. A setup script
downloads the v0.0.25 source with Git into the ignored build folder, as the prototype did.

### Pieces to log

Settings storage, settings screen, enable-extension screen, and walkthrough.

## What gets logged

[`docs/blood-port/log.md`](../../blood-port/log.md) gets one row per piece, written when the piece is
finished and before the next one starts.

| Column | Counting rule |
|---|---|
| Original tests | Passed out of total, unmodified |
| Translated tests | Passed out of total, rewritten in Blood |
| Compile-and-fix rounds | Each time Blood refused the code and it had to be edited |
| Test-and-fix rounds | Each time code compiled but failed a test and had to be edited |
| User interventions | Each time the user had to correct, explain or unblock something. Approvals and planned manual checks don't count |
| Blood problems | Numbered, with the effect |
| AI problems | Numbered, with the effect |
| Unclear | Numbered, with both possible causes |
| Compile and build times | Median of 5 runs, measured by script when the piece is finished: first check with an empty cache, check after a one-line change, and WebAssembly build with an empty cache and after a one-line change |
| Bugs found, by stage | Mistakes in the port, counted once at the stage that first caught them: compile, Blood tests, original tests, comparison, or Safari. Original-app bugs found during the piece are counted separately |

**Whose problem is it?** It's Blood's if Blood didn't do what its documentation says, lacked
something the port needed, or gave a misleading error. It's the AI's if the documentation gave the
right answer. Unclear cases are marked "unclear".

**Original-app bugs** go in their own file, never in the Blood column. A difference found by the
comparison test is a port bug unless the original's own result is wrong.

## Left to the builder

- How the engine keeps its state between calls, and the exact exported functions.
- The order of modules within stage 1, as long as the state machine comes last.
- The window's layout, as long as the content and labels match the Swift app.

## Calls made without asking

- The original bugs are reproduced, not fixed.
- The test app has its own bundle ID and settings, separate from the installed app.
- Accessibility gaps and the speed target are logged results, not blockers.
- An open window doesn't refresh, as in the original.
- The Blood build and tests run locally, not in GitHub's checks. Those keep testing the original.
- The build script is TypeScript, like `bump-version.ts`.
