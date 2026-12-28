# Blood App Window Implementation Plan (stage 2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace SpeedReader's macOS window with one written in Blood that shares its settings with the Safari extension, and log how the AI-driven port goes.

**Architecture:** Pure Blood modules hold the settings and onboarding rules. One module talks to macOS's settings store (`NSUserDefaults`). Screens are drawn from one state value and send messages; a pure `apply` function turns a message into a new state plus a list of things to save. A script copies the code next to Blood's UI library to build it, because Blood refuses linked folders.

**Tech Stack:** Blood 0.0.25 with its `ui`, `ui.app` and `objc` packages, TypeScript (Bun) for scripts, `codesign`.

**Spec:** [docs/superpowers/specs/2026-12-28-blood-port-design.md](../superpowers/specs/2026-12-28-blood-port-design.md), Stage 2. The user approved the layout mockup on 2026-12-28.

## Global Constraints

- Don't edit anything under `SpeedReader/` or any existing test.
- Blood is pinned: `toolchain: "0.0.25"`, UI library from tag `v0.0.25`, commit `427981f4d5a53da52eaa1f70b75170bd23c2de46`.
- Settings group: `4AKSB2RDBU.com.chriscantu.SpeedReaderBlood`. Extension ID: `com.chriscantu.SpeedReaderBlood.SpeedReaderExtension`. Never use the real app's IDs.
- Labels and wording match the Swift app exactly. Reproduce original bugs and list new ones in `docs/blood-port/original-app-bugs.md`.
- Dark only. Every control has a spoken label and works from the keyboard. Each slider has minus and plus buttons.
- Leave out the debug section and crash reporting.
- Built files aren't committed. Trust `blood build` and `blood test`, not `blood check`.
- After each ported piece, add its rows to `docs/blood-port/log.md`: tests, compile-and-fix rounds, times the user stepped in, build times, bugs found, and whether Blood or the AI caused each problem.
- After three failed rounds on something the spec gives a fallback for, use the fallback and log it.

## Review Focus

- **A saved value has the wrong type or is out of range:** show the default or the nearest limit, never 0 (Task 2).
- **A setting was never saved:** show the default. macOS returns 0 for a missing number (Task 2).
- **The settings store can't be opened:** show the sync warning and keep the window usable (Tasks 2 and 4).
- **A slider is dragged quickly:** the last value shown is the value saved (Task 4).
- **The app is quit halfway through the walkthrough:** the next launch opens the walkthrough at step 1, as the Swift app does (Tasks 3 and 5).

## Files

| File | Holds |
|---|---|
| `scripts/setup-blood-ui.ts` | Downloads Blood's UI source and assembles the build folder |
| `blood/app/package.blood` | Package definition and macOS calls it may use |
| `blood/app/settings.blood` | Choices, limits, defaults and conversion rules |
| `blood/app/store.blood` | Reading and writing `NSUserDefaults` |
| `blood/app/onboarding.blood` | Onboarding phases and their rules |
| `blood/app/state.blood` | Window state, messages and `apply` |
| `blood/app/settings_view.blood` | Settings screen |
| `blood/app/onboarding_view.blood` | Enable-extension screen and walkthrough |
| `blood/app/safari.blood` | Opening Safari's extension settings |
| `blood/app/main.blood` | Opens the window, loads fonts, saves changes |
| `blood/app/*_tests.blood` | Tests beside each module |
| `docs/blood-port/converted-swift-tests.md` | Where each Swift test went |
| `docs/blood-port/window-checklist.md` | Manual checks, replacing the 14 Swift UI tests |

---

### Task 1: Build folder and an empty window

**Files:** Create `scripts/setup-blood-ui.ts`, `tests/blood/setup-blood-ui.test.ts`, `blood/app/package.blood`, `blood/app/main.blood`. Modify `Makefile`, `scripts/build-blood-app.ts` and its test.

**Interfaces — produces:**
- `assembleWorkspace(uiSource: string, appSource: string, workspace: string): void`
- `installWindow(app: string, binary: string): void`, which replaces the app's main program
- `make build-blood-window` → `build/blood-window/SpeedReader`; `make test-blood-window`
- `bun run scripts/build-blood-app.ts blood --window-only`, which swaps the window in an app that's already built, then signs and verifies it

- [ ] **Step 1: Write failing tests**
  - `assembleWorkspace` copies `pkg/` and the app into `pkg/` and `apps/speedreader/`, and writes `Workspace { members: ["pkg/**", "apps/*"] }`.
  - Running it again after deleting an app file removes that file from the build folder.
  - `installWindow` replaces `Contents/MacOS/SpeedReader`, and throws `Run "make build-blood-window" first` when the binary is missing.
- [ ] **Step 2:** Run `bun test tests/blood/setup-blood-ui.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement. The script clones the tag into `build/blood-src` only when it's missing, then throws if the commit isn't the pinned one. `installWindow` copies to a new file and renames it over the old one, because macOS can kill a signed program overwritten in place.
- [ ] **Step 4:** Make the `blood` variant always install the Blood window. `baseline` keeps the Swift one.
- [ ] **Step 5:** Add a `main.blood` that opens a 520 × 900 window titled "SpeedReader".
- [ ] **Step 6:** Run the tests and `make build-blood-window`. Expected: PASS, and the binary exists.
- [ ] **Step 7:** Log that Blood refuses linked workspace folders, and that its offscreen picture demo exits with code 2 in the AI's sandbox (cause not confirmed). Commit.

### Task 2: Settings storage

**Files:** Create `settings.blood`, `store.blood`, `settings_tests.blood`, `store_tests.blood`, `docs/blood-port/converted-swift-tests.md`.

**Interfaces — produces:**
- Enums `ReaderFont { System, OpenDyslexic, NewYork, Georgia, Menlo }`, `Paper { White, Cream, Slate, Black }`, `Alignment { FocusLock, Center }`, each with `label`, `saved_name` and `from_saved(str) -> Option<Self>`
- `struct Settings { wpm: i64, font, paper, font_size: i64, punctuation_pause: bool, alignment, chunk_size: i64 }` with `Settings.defaults()`
- `clamp_wpm`, `clamp_font_size`, `clamp_chunk_size`: `(i64) -> i64`; `paper_from_theme(Option<str>) -> Paper`
- `open_store(suite) -> Option<Store>`; the caller uses the standard store when it's `None`
- `Store.whole_number(key) -> Option<i64>`, `Store.flag(key) -> Option<bool>`, `Store.text(key) -> Option<str>`, `Store.set_whole_number`, `Store.set_flag`, `Store.set_text`, `Store.set_seconds(key, f64)`, `Store.remove(key)`
- `load_settings(Store) -> Settings`, which migrates the old theme first; `save_setting(Store, Change)`
- `enum Change { Wpm{to}, Font{to}, Paper{to}, FontSize{to}, PunctuationPause{to}, Alignment{to}, ChunkSize{to} }`

**Values:** speed 100–600, default 250. Text size 24–96, default 42. Words per flash 1–3, default 1. Punctuation pause on. Font `system`, alignment `orp`, paper `cream`. Saved font names: `system`, `opendyslexic`, `newYork`, `georgia`, `menlo`. Alignment: `orp`, `center`.

- [ ] **Step 1: Translate 47 of the 62 tests in `SettingsTests.swift`**, keeping their names in snake case. Each store test uses its own suite name, emptied before and after. List the other 15 with reasons in `converted-swift-tests.md`: 14 `testSaveSettings…` tests cover the extension's Swift handler, which doesn't move, and `testAppGroupUnavailableWithInvalidSuite` repeats the test before it.
- [ ] **Step 2: Add tests the Swift suite lacks:** words per flash clamps to 1–3 and falls back to 1 for text; a speed that was never saved loads as 250; a saved `250.5` loads as 250 by default and a saved punctuation value of `2` loads as on (Swift's `as? Int` and `as? Bool` reject both).
- [ ] **Step 3:** Run `make test-blood-window`. Expected: FAIL, names not defined.
- [ ] **Step 4:** Implement. Read numbers with `objectForKey:` and check for `NSNumber` first, since `integerForKey:` returns 0 for missing values and converts text.
- [ ] **Step 5:** Run `make test-blood-window`. Expected: PASS. Then change one limit, one saved name and the migration rule in turn, and confirm a test fails each time.
- [ ] **Step 6:** Log the piece. Commit.

### Task 3: Onboarding rules

**Files:** Create `onboarding.blood`, `onboarding_tests.blood`. Modify `converted-swift-tests.md`.

**Interfaces — consumes:** `Store`. **Produces:**
- `enum Phase { EnableExtension, SafariWalkthrough, Completed }`; saved names `enableExtension`, `safariWalkthrough`, `completed`
- `struct Onboarding { phase: Phase, replaying: bool }`, `Onboarding.shows_onboarding() -> bool`
- `load_onboarding(Store) -> Onboarding`, which applies the `hasCompletedOnboarding` migration
- `complete_enable_extension(mut Onboarding, Store)`, `complete_walkthrough(mut Onboarding, Store, now_seconds: f64)`, `replay_walkthrough(mut Onboarding, Store)`, `dismiss_replay(mut Onboarding)`, `record_step(Store, step: i64)`

- [ ] **Step 1:** Translate all 15 `OnboardingCoordinatorTests` and 9 of the 10 `OnboardingPhaseTests`. `testRecordWalkthroughStep` is iOS only, so list it as left out. The time is passed in, so check the exact saved value.
- [ ] **Step 2:** Add a test: quitting during the walkthrough and loading again gives `SafariWalkthrough`.
- [ ] **Step 3:** Run `make test-blood-window`. Expected: FAIL, names not defined.
- [ ] **Step 4:** Implement. Each function does nothing in the wrong phase, as in Swift.
- [ ] **Step 5:** Run it again. Expected: PASS. The conversion document now accounts for all 87 Swift unit tests: 71 translated, 16 left out. Log this with settings storage. Commit.

### Task 4: Settings screen

**Files:** Create `state.blood`, `settings_view.blood`, `state_tests.blood`, `settings_view_tests.blood`. Modify `main.blood`.

**Interfaces — consumes:** Tasks 2 and 3. **Produces:**
- `struct AppState { settings, onboarding, step: i64, sync_available: bool, open_menu: Option<Menu>, safari_error: Option<str> }`
- `enum Msg`, one entry per control
- `apply(mut AppState, Msg) -> Vec<Effect>`; `enum Effect { Save { change: Change }, CompleteEnable, CompleteWalkthrough, Replay, RecordStep { step: i64 }, OpenSafari }`
- `draw_settings(AppState, mut ui.View<Msg>)`

- [ ] **Step 1: Write failing tests**
  - `apply`: speed plus from 250 → 275 with one save; plus at 600 and minus at 100 change nothing; text size steps by 2 within 24–96; three quick slider messages save the last value last; choosing a menu item closes the menu.
  - Screen, using Blood's test window: every control's spoken label is present ("Words per minute", "Words per minute, lower", "Words per minute, higher", the same three for "Font size", "Pause on punctuation", "Words per flash", "Font", "Paper", "Word Alignment", "How to Use in Safari").
  - The warning "Settings Sync Unavailable" appears only when `sync_available` is false.
  - The preview shows "knowledge", "the quick" and "the quick brown" for 1, 2 and 3 words.
  - Tab reaches every control, and Space or Return works it.
  - Blood's `lint_layout` and `lint_contrast` report nothing at 520 × 900, or at 400 × 500, the Swift app's minimum.
- [ ] **Step 2:** Run `make test-blood-window`. Expected: FAIL, names not defined.
- [ ] **Step 3:** Implement the approved layout. The page scrolls when the window is short.
- [ ] **Step 4:** Load the fonts: Georgia, Menlo and New York by name, and `OpenDyslexic-Regular.otf` from the app's resources. `ui.app.run` takes no fonts, so `main.blood` uses `ui.app.Runner` and `set_fonts`. If a font doesn't load, the preview uses the system font and shows the chosen font's name.
- [ ] **Step 5:** Run the tests. Expected: PASS.
- [ ] **Step 6: User check.** Swap in the window with `--window-only`. The user opens it, tries each control, and sends screenshots at 24, 42 and 96 px and in each font. Expected: every control changes the reader in Safari after it's reopened.
- [ ] **Step 7:** Log the piece, including which fonts loaded. Commit.

### Task 5: Enable-extension screen and walkthrough

**Files:** Create `onboarding_view.blood`, `safari.blood`, `onboarding_view_tests.blood`. Modify `state.blood`, `main.blood` and `state_tests.blood`.

**Interfaces — consumes:** Task 4. **Produces:** `draw_enable`, `draw_walkthrough`: `(AppState, mut ui.View<Msg>)`; `open_safari_settings()`

- [ ] **Step 1: Write failing tests**
  - A first launch shows the enable screen with its four written steps and no way past it except "Done — show me how to use it".
  - "Done" opens walkthrough step 1. "Next" and "Back" move between steps, and each move saves the new step, counted from 0. A replay saves no steps. "Back" is missing on step 1. Step 4 says "Got it".
  - "Skip" and "Got it" finish onboarding and show settings. In a replay they close it without changing the saved finish time.
  - "How to Use in Safari" starts a replay at step 1 and adds one to the replay count.
  - Each step's title, text and spoken picture description match the Swift app.
  - A Safari error shows "Unable to Open Settings" with "OK".
- [ ] **Step 2:** Run `make test-blood-window`. Expected: FAIL, names not defined.
- [ ] **Step 3:** Implement the screens from the mockup, with the app's real icon. Record steps when `SafariWalkthroughView_macOS.swift` does: only when the step changes, and never in a replay. Saved numbers start at 0, so moving to the second step saves 1.
- [ ] **Step 4:** Implement `open_safari_settings` with `showPreferencesForExtensionWithIdentifier:completionHandler:`. A trial build of this call succeeded, but it hasn't been run. macOS answers on another thread, so the answer goes into a thread-safe value that the window checks while it waits. Fallback: written steps only.
- [ ] **Step 5:** Run the tests. Expected: PASS.
- [ ] **Step 6: User check.** Run the first-launch flow, the Safari button and a replay. Expected: Safari opens its extension settings, or the alert appears.
- [ ] **Step 7:** Log the two pieces separately. Commit.

### Task 6: Final checks and pull request

**Files:** Create `docs/blood-port/window-checklist.md`. Modify `docs/blood-port/log.md`, `STRUCTURE.md` and the design doc's results table.

- [ ] **Step 1:** Write the checklist: each of the 9 macOS UI tests in `OnboardingUITests.swift` as a manual check, and the 5 iOS ones as left out.
- [ ] **Step 2: User checks.** The checklist; a settings change in each direction between the window and Safari; one VoiceOver pass through every screen. Record gaps in the log.
- [ ] **Step 3:** Run `make test-blood-window`, `make test-blood`, `make test-js`, `npx eslint .` and `blood lint`. Expected: all pass. Confirm `git diff main --stat -- SpeedReader` is empty.
- [ ] **Step 4:** Get one independent review of the branch. Fix important findings test-first.
- [ ] **Step 5:** Write the stage summary: totals for tests, rounds, times the user stepped in, build times, and Blood problems against AI problems.
- [ ] **Step 6:** Push the branch and open a draft pull request against `feature/blood-port`, or `main` if PR #5 has merged.
