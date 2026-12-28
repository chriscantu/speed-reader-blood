# Blood port log

One row per ported piece, filled in as the work happens. The counting rules are in the
[design doc](../superpowers/specs/2026-12-28-blood-port-design.md#what-gets-logged).

**Read this with the results:** Blood ships a guide written for AI coding agents, and the AI used
it. The log measures "AI plus that guide", not AI working from memory.

## Prototypes (thrown away)

| Piece | Tests | Compile-and-fix rounds | User interventions | Blood problems |
|---|---|---|---|---|
| Focus letter as WebAssembly | Matched the JavaScript on 20,006 words. Original tests not run. | 1 | 0 | B1 |
| Sample settings window | 1 new test passed | 0 | 0 | B2, B3, B4 |
| Passing records between JavaScript and Blood | Ran as expected. No tests | 0 | 0 | None |

The user ran one planned check: both prototypes worked in Safari on wikipedia.org and github.com.

## Ported pieces

| Piece | Original tests | Translated tests | Compile-and-fix rounds | Test-and-fix rounds | User interventions | Blood problems | AI problems | Unclear |
|---|---|---|---|---|---|---|---|---|

### Compile and build times

Median of 5 runs, in seconds, measured when each piece was finished. "Empty" means an empty cache;
"change" means after a one-line change. The JavaScript original has no compile step.

| Piece | Lines of Blood | Check, empty | Check, change | Build, empty | Build, change |
|---|---|---|---|---|---|

### Bugs found, by stage

Mistakes in the port, counted once at the stage that first caught them. The last column counts bugs
that were already in the original app.

| Piece | Compile | Blood tests | Original tests | Comparison | Safari | Original-app bugs |
|---|---|---|---|---|---|---|

## Blood problems

| # | Problem | Effect |
|---|---|---|
| B1 | `blood check` accepted an exported function that `blood build` and `blood test` refused, because the package file didn't declare the export. | One extra round |
| B2 | On macOS, sliders reach VoiceOver as buttons with a percentage and no way to increase or decrease. Found by reading Blood's source; not tried with VoiceOver. | Needs a workaround in the window |
| B3 | No support found in the macOS UI code for the system text size, contrast or reduced-motion settings. | Accessibility loss |
| B4 | The package downloader needs a private folder in `/tmp`, and no setting was found that moves it. | Blocked in the AI's sandbox; the source was fetched with Git instead |

## AI problems

| # | Problem | Effect |
|---|---|---|
| A1 | The AI told the user that Blood could mark sliders as adjustable, from a function signature, before reading the macOS code. The macOS code ignores it. | Corrected before design |

## Unclear

| # | Problem | Possible causes |
|---|---|---|
