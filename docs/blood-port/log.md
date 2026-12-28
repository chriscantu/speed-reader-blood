# Blood port log

One row per ported piece, filled in as the work happens. The counting rules are in the
[design doc](../superpowers/specs/2026-12-28-blood-port-design.md#what-gets-logged).

**Read this with the results:** Blood ships a guide written for AI coding agents, and the AI used
it. The log measures "AI plus that guide", not AI working from memory.

## Decision: no migration for now

**2026-12-28:** SpeedReader stays in Swift and JavaScript. This port stays as an experiment, and Blood is
worth checking again as it develops.

**Why:** the port works, but it would be harder to support than the original. Reliability, testing and
debugging matter more here than speed.

- **The connecting code is a risk.** Blood and JavaScript share memory by position, and no compiler checks
  that both sides agree. The original has no such layer.
- **Crashes in the browser build are hard to trace.** With the same bug put in both engines, JavaScript
  named the file and line. Blood's WebAssembly build only said "Unreachable code should not be executed".
  Blood's own tests did name the file and line. This was run in Bun, not Safari.
- **Blood 0.0.25 is pre-alpha.** The port ran into 19 Blood problems (B1 to B19).

**Reconsider if most of these become true:**

1. A crash in the WebAssembly build names the Blood file and line.
2. Blood generates the JavaScript connecting code.
3. Blood is out of pre-alpha and says what it will keep compatible.
4. Code that passes `blood check` and the tests also passes the full build.
5. The UI library's accessibility gaps are fixed. This matters only for the app window.

**How to check:** build this port with the new Blood version, run its tests, repeat the crash comparison,
and see which of B1 to B19 are gone.

## Engine stage summary

The reading engine is ported. All 167 original tests pass, unmodified, against it.

| Measure | Result |
|---|---|
| Original tests passing | 167 of 167 |
| Original tests also translated to Blood | 113. The other 54 check work that stays in JavaScript |
| Compile-and-fix rounds | 0 for the five pieces, 1 for the prototype, 1 for the translated tests |
| Test-and-fix rounds | 0 |
| User interventions while porting | 0. The user did help set up the test apps (A2) |
| Port bugs found | 0 at every stage |
| Safari regression tests | 70 of 71, with the same result on every test as the original. The one failure is an outdated test (Q10) |
| Full build, empty cache | About 3 seconds |
| Build after a one-line change | Under 0.2 seconds |

The Blood problems that cost the most were small: undeclared exports that one command accepted and
others refused (B1), helpers that can't call exported functions (B5), and a downloader that didn't work
in the AI's sandbox (B4).

**What this stage can't tell us:**

- **How AI does at designing in Blood.** The AI translated working JavaScript with a full set of tests.
- **How Blood does on harder code.** The engine is 377 lines of arithmetic and lists, with no files,
  network, windows or concurrency. The app window will test more of the language.
- **How it feels over long reading.** The Safari tests are short. The user also read a real article for a
  few minutes without problems.
- **Whether the results repeat.** This was one AI, one attempt, on one Mac.

## App window stage summary

The macOS window is ported: settings, first-run setup, the Safari walkthrough, and the button that opens
Safari's settings. It works in the real app and shares its settings with the Safari extension.

| Measure | Result |
|---|---|
| Swift unit tests translated | 71 of 87. The other 16 cover code that didn't move, iOS, or a repeat of another test |
| Window tests in total | 125 passing: 71 translated and 54 new |
| Compile-and-fix rounds | 11 for the pieces below, 4 for the prototype and setup |
| Test-and-fix rounds | 11 |
| User interventions | 1, for two layout bugs |
| Port bugs that the tests missed | 4: two layout bugs and an unnamed control, found by the user, and Page Down changing a slider, found by the independent review. The review also found rare problems in the Safari error alert (A9) |
| Blood problems | 14 (B6 to B19) |
| AI problems | 5 (A5 to A9) |
| Full build, empty cache | 4.89 seconds |
| Build after a one-line change | 1.18 seconds |
| Size | 1,441 lines of Blood, without tests |

**The window was harder than the engine.** The engine needed no fixes while porting. The window needed 22
rounds, and four bugs got past its tests. Two likely reasons: the engine had original tests that ran
unmodified, and it needed nothing from macOS or a UI library.

**What went well:** storage and first-run rules were right the first time their tests ran. Calling macOS
from Blood worked, including an answer from Safari on another thread. Builds stayed fast.

**What cost the most:**

- **The UI library**, with 7 of the 14 Blood problems (B12 to B15 and B17 to B19).
- **Commands that disagree.** Code passed one Blood command and was refused by another (B1, B6, B16).
- **An AI that can't see the window.** Layout and real fonts needed the user's screenshots.

**What this stage can't tell us:** how a skilled Blood programmer would do, whether the results repeat, or
how the window holds up over long use. The AI also wrote both the translated tests and the code.

## Prototypes (thrown away)

| Piece | Tests | Compile-and-fix rounds | User interventions | Blood problems |
|---|---|---|---|---|
| Focus letter as WebAssembly | Matched the JavaScript on 20,006 words. Original tests not run. | 1 | 0 | B1 |
| Sample settings window | 1 new test passed | 0 | 0 | B2, B3, B4 |
| Passing records between JavaScript and Blood | Ran as expected. No tests | 0 | 0 | None |
| Settings shared with the extension | 1 new test passed. The user confirmed that settings travel both ways between the window and Safari | 3 | 0 | B6, B7 |
| Empty app window and build setup | 4 new script tests passed | 1 | 0 | B8, B9 |

The user ran one planned check: both prototypes worked in Safari on wikipedia.org and github.com.

## Ported pieces

| Piece | Original tests | Translated tests | Compile-and-fix rounds | Test-and-fix rounds | User interventions | Blood problems | AI problems | Unclear |
|---|---|---|---|---|---|---|---|---|
| Focus letter | 13 of 13 | 8 of 13 | 0 (a prototype came first) | 0 | 0 | None | None | None |
| Words and delays | 34 of 34 | 31 of 34 | 0 | 0 | 0 | None | None | None |
| Word groups | 10 of 10 | 9 of 10 | 0 | 0 | 0 | None | None | None |
| Number limits | 29 of 29 | 9 of 29 | 0 | 0 | 0 | None | None | None |
| Playback | 81 of 81 | 56 of 81 | 0 | 0 | 0 | None | None | None |

"Translated tests" counts originals that also exist as Blood tests. The rest check work that stays in
JavaScript; [converted-tests.md](converted-tests.md) lists all 167 with reasons.

Translating them took one extra compile-and-fix round (B5) and no test-and-fix rounds. With only the
translated tests running, seven deliberate mistakes were all caught, at least one in each piece.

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
| Words and delays | 0 | 0 | 0 | 0 | 0. The rebuilt app passed 70 of 71 Safari tests; the one failure also happens on the original, from an outdated test (Q10) | 0 |
| Word groups | 0 | 0 | 0 | 0 | 0. Full engine: same 71 results as the original | 0 |
| Number limits | 0 | 0 | 0 | 0 | 0. Full engine: same 71 results as the original | 0 |
| Playback | 0 | 0 | 0 | 0 | 0. Full engine: same 71 results as the original | 0 |

### Do the tests notice mistakes?

The port passed on the first try, so each rule was broken on purpose to check the tests. Every
break was caught, but the original tests alone missed three of the eleven.

| Mistake made on purpose | Original tests | Comparison with the original |
|---|---|---|
| Wrong focus fraction | Caught | Caught |
| A rare space character left out | Missed | Caught |
| Wrong sentence pause | Caught | Caught |
| Groups cross sentences | Caught | Caught |
| Wrong top speed | Caught by the playback tests, missed by the number limit tests | Caught |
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
| Blood, as first ported | 5.1 ms | 7.5 ms |
| Blood, with leaner connecting code | 3.2 ms | 5.2 ms |

The WebAssembly file is 13 KB.

**Blood's own code wasn't the slow part.** Timing each step of the first port (median of 200 runs, about
4.5 ms in total) showed:

| Step | Time |
|---|---|
| Blood splits and groups the words | 1.0 ms |
| JavaScript copies the text into Blood's memory | 0.2 ms |
| JavaScript turns Blood's records back into word and chunk objects | 3.4 ms |

The AI had written the last step with a temporary object for every word (A10). Plain loops removed most of
that cost. What remains comes mainly from the design: the reader needs JavaScript objects, so every
word is built a second time. Another language compiled to WebAssembly would have a similar cost.

The first open of an article matters most, because the code hasn't warmed up yet. It took 10.6 ms at first
and takes 6.2 ms now, against 4.6 ms for the original (median of 15 fresh starts). None of this was
measured in Safari itself.

## App window (stage 2)

The Swift tests can't run against Blood, so they were translated, which is weaker evidence.
[converted-swift-tests.md](converted-swift-tests.md) says where each one went.

| Piece | Swift tests translated | New tests | Compile-and-fix rounds | Test-and-fix rounds | User interventions | Blood problems | AI problems |
|---|---|---|---|---|---|---|---|
| Settings storage | 47 of 62 | 5 | 4 | 0 | 0 | B10, B11 | None |
| Onboarding rules | 24 of 25 | 2 | 1, a function the tests couldn't see | 0 | 0 | None | None |
| Settings screen | None. The Swift app has no unit tests for it | 26 | 4 | 8 | 1, two layout bugs found in the real window | B12 to B15, B18 | A5 to A8 |
| Setup screen and Safari button | None. The Swift app has only UI tests for it | 9 | 2 | 2 | 0. All user checks passed | B16, B17 | A9 |
| Walkthrough | None. The Swift app has only UI tests for it | 6 | 0 | 0 | 0. All user checks passed | None | None |
| Startup, fonts and saving | None. The Swift app has no unit tests for them | 6 | 0 | 1, a wrong count in a test | 0 | None | None |

**Build times**, in seconds, median of 3. They include Blood's UI library, which the engine doesn't use.

| Piece | Build, empty cache | Build, change |
|---|---|---|
| Settings storage | 4.25 | 1.00 |
| Settings screen | 4.44 | 1.11 |
| Setup screen and walkthrough, the whole window | 4.89 | 1.18 |

**Do the tests notice mistakes?** Rules were broken on purpose to find out.

| Piece | Caught | What was broken |
|---|---|---|
| Settings storage | 4 of 4 | The top speed, a saved font name, deleting the old theme, checking a number's type |
| Onboarding rules | Not tried | |
| Settings screen | 5 of 5 | Saving unchanged values, the text size step, the scroll direction, the smallest preview size, what a menu tells VoiceOver |
| Setup screen and walkthrough | 3 of 4 | Saving steps during a replay, "Back" on step 1, where a replay starts. The one missed, asking to finish setup during a replay, changes nothing for the user because a second rule also blocks it |
| Startup and saving | 3 of 3 | Reporting that shared settings failed, where the walkthrough reopens, saving a dragged speed |

**Independent review:** one important bug, A7, now fixed. The tests had missed it, because none of them pressed
the real key with a slider in focus.

## Blood problems

| # | Problem | Effect |
|---|---|---|
| B1 | `blood check` accepted an exported function that `blood build` and `blood test` refused, because the package file didn't declare the export. | One extra round |
| B2 | On macOS, sliders reach VoiceOver as buttons with a percentage and no way to increase or decrease. Found by reading Blood's source, then confirmed by the user: the speed slider is read on a 0 to 100 scale, not in words per minute. | Needs a workaround in the window |
| B3 | No support found in the macOS UI code for the system text size, contrast or reduced-motion settings. | Accessibility loss |
| B4 | The package downloader needs a private folder in `/tmp`, and no setting was found that moves it. | Blocked in the AI's sandbox; the source was fetched with Git instead |
| B5 | A helper function can't call an exported function, even in the same package. Shared code has to move into a plain function that both call. | One extra round, and two small extra functions in the engine |
| B6 | `blood check` accepted code that `blood test` and `blood build` refused, because an owned object wasn't used up on every path. Same kind of gap as B1. | Two extra rounds |
| B7 | Blood's Objective-C package has no public way to hand a newly allocated object to its `init` method. The declaration that looks right is refused only when building. | Worked around with a plain handle that has no owner check |
| B8 | A Blood workspace refuses linked folders, so an app outside the UI library's folder has to be copied in before each build. | One extra setup script |
| B9 | Blood's offscreen picture demo exits with code 2 in the AI's sandbox. The cause isn't confirmed; the sandbox may block graphics. | The AI can't see the window, so the user takes the screenshots |
| B10 | Putting Blood's memory arena in a group of services gave the error "unsupported construct: provide", with no hint about which service was wrong. | One extra round, and a guess |
| B11 | A type that can be copied can't hold one of the Objective-C package's object handles, so the settings store uses a plain handle that the compiler can't check after it's closed. | One extra round |
| B12 | In Blood's UI library, Tab reaches only the controls that are on screen, and no key scrolls the page. In a short window, a keyboard user can't reach the lower controls. | Added Page Up and Page Down, which scroll the page so Tab can reach the rest |
| B13 | Blood's layout check reports problems in correct screens: the library's own icon buttons (the hidden label counts as bad padding), and any page that scrolls to the window's edge. | The tests skip those two reports |
| B14 | `ui.app.run`, the simple way to open a window, can't load fonts. | The app has its own copy of the library's 50-line window loop |
| B15 | Blood's UI library draws the page behind the window's title bar and hides the title, and nothing in its test window shows this. | "Reading Speed" appeared under the window buttons. The app now draws its own title bar area |
| B16 | The clock can't be provided to `main` by its usual name, only as `std.sys.Clock.Live`. The error is the same "unsupported construct: provide" as B10. All tests passed; only the full build refused it. | One extra round, and four trial builds to find the cause |
| B17 | `speak`, a library function that tests use to read a control's spoken label, garbles characters such as "—". The labels sent to VoiceOver are fine. | One test had to find its button another way |
| B18 | The library's slider takes Page Up and Page Down for itself, with no option to turn that off. | The app removes those two key bindings from the library's own list, which could break with a new version |
| B19 | Blood's UI library hides the window's title (B15), and VoiceOver didn't tell the user which page they were on. | Accessibility gap, not fixed |

## AI problems

| # | Problem | Effect |
|---|---|---|
| A1 | The AI told the user that Blood could mark sliders as adjustable, from a function signature, before reading the macOS code. The macOS code ignores it. | Corrected before design |
| A2 | The AI's test app kept the name "SpeedReader" in its menu bar, so it looked like the installed app and settings were probably changed in the wrong one. | Extra rounds of user checks before porting |
| A3 | The AI's first check that the original tests really run against Blood would have passed even without the redirect. Found by running it without the redirect on purpose. | Fixed before any result relied on it |
| A4 | The check before each Safari run could pass with two test apps on, so results from the original could have counted as Blood's. Found by the independent review. | Fixed before any result relied on it |
| A5 | Several of the AI's screen tests were wrong at first: they matched "Words per minute, lower" when looking for "Words per minute", and assumed focusing a control scrolls to it. | Extra test rounds. The second led to finding B12 |
| A6 | The AI shrank the preview text in proportion to its size, but San Francisco spaces small letters wider. | "the quick brown" wrapped at 96px. Only the real window showed it, because Blood's test font has even spacing |
| A7 | The AI added Page Down to scroll the page (B12), without noticing that a focused slider also uses that key. The reading speed dropped from 250 to 100, and was saved, when someone only wanted to scroll. | Found by the independent review, not by the tests. Fixed, with a test that presses the real key |
| A8 | The AI left the "Words per flash" buttons without a spoken name for the group, so VoiceOver doesn't say what 1, 2 and 3 are for. The Swift app names them. | Found by the user with VoiceOver. Not fixed |
| A9 | The AI's code for receiving Safari's errors could freeze the window if macOS woke it with nothing to read, ran two errors together, and showed nothing for an error without text. | Found by the independent review, by reading and by trial. Fixed, with a test for each |
| A10 | The AI's JavaScript for reading Blood's results created a temporary object for every word. It reported the slowdown without looking for the cause. | Opening an article took about twice as long as the original. Found when the user asked why. Fixed after the port was finished |

## Unclear

| # | Problem | Possible causes |
|---|---|---|
