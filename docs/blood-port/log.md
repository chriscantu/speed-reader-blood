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
| Focus letter | 13 of 13 | Task 8 | 0 (a prototype came first) | 0 | 0 | None | None | None |
| Words and delays | 34 of 34 | Task 8 | 0 | 0 | 0 | None | None | None |
| Word groups | 10 of 10 | Task 8 | 0 | 0 | 0 | None | None | None |
| Number limits | 29 of 29 | Task 8 | 0 | 0 | 0 | None | None | None |
| Playback | 81 of 81 | Task 8 | 0 | 0 | 0 | None | None | None |

### Compile and build times

Median of 5 runs, in seconds, measured when each piece was finished. "Empty" means an empty cache;
"change" means after a one-line change. The JavaScript original has no compile step.

| Piece | Lines of Blood | Check, empty | Check, change | Build, empty | Build, change |
|---|---|---|---|---|---|
| Focus letter | 17 | 0.18 | 0.02 | 2.94 | 0.12 |
| All pieces up to words and delays | 137 | 0.19 | 0.02 | 3.04 | 0.14 |
| All pieces up to word groups | 163 | 0.19 | 0.02 | 3.17 | 0.16 |
| All pieces up to number limits | 220 | 0.20 | 0.01 | 3.10 | 0.17 |
| All pieces, the whole engine | 371 | 0.21 | 0.02 | 3.16 | 0.18 |

### Bugs found, by stage

Mistakes in the port, counted once at the stage that first caught them. The last column counts bugs
that were already in the original app.

| Piece | Compile | Blood tests | Original tests | Comparison | Safari | Original-app bugs |
|---|---|---|---|---|---|---|
| Focus letter | 0 | 0 | 0 | 0 | 0. Same run as the next row | 1 (bug 10) |
| Words and delays | 0 | 0 | 0 | 0 | 0. The rebuilt app passed 70 of 71 Safari tests; the failure looks like an outdated test (Q10) | 0 |
| Word groups | 0 | 0 | 0 | 0 | Not run yet | 0 |
| Number limits | 0 | 0 | 0 | 0 | Not run yet | 0 |
| Playback | 0 | 0 | 0 | 0 | Not run yet | 0 |

### Do the tests notice mistakes?

The port passed on the first try, so each rule was broken on purpose to check the tests. Every
break was caught, but the original tests alone missed four of the eleven.

| Mistake made on purpose | Original tests | Comparison with the original |
|---|---|---|
| Wrong focus fraction | Caught | Caught |
| A rare space character left out | Missed | Caught |
| Wrong sentence pause | Caught | Caught |
| Groups cross sentences | Caught | Caught |
| Wrong top speed | Missed by its own test file | Caught |
| Punctuation pause ignored | Caught | Caught |
| Next sentence skips one | Caught | Caught |
| Reading time not rounded up | Caught | Caught |
| Highlight one word too long | Caught | Caught |
| Old article never freed | Missed | Caught |
| Out-of-date view of memory | Missed | Caught |

### Speed

Time to open a 50,000-word article, median of 30 runs in Bun on the user's Mac. The target was
under 100 ms.

| Engine | Median | Slowest |
|---|---|---|
| Original JavaScript | 2.6 ms | 4.1 ms |
| Blood | 5.1 ms | 7.5 ms |

The WebAssembly file is 13 KB. Why Blood is slower wasn't profiled.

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
| A2 | The AI's test app kept the name "SpeedReader" in its menu bar, so it looked like the installed app and settings were probably changed in the wrong one. | Extra rounds of user checks before porting |
| A3 | The AI's first check that the original tests really run against Blood would have passed even without the redirect. Found by running it without the redirect on purpose. | Fixed before any result relied on it |

## Unclear

| # | Problem | Possible causes |
|---|---|---|
