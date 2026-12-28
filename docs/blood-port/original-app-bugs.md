# Bugs and issues found in the original app

The Blood port copies the original app's behavior, so working on it exposes problems that were
already there. This file lists them. They are **not** Blood problems and **not** port problems.

**Policy:** the port reproduces these bugs and does not fix them. Fixing one side would make the
"same answer as the original" comparison meaningless. Each fix is a separate decision, made in the
original code first.

**How each was confirmed**

- **Ran it:** a script ran the original code and showed the wrong result.
- **Read it:** found by reading the code. Not yet reproduced.

## Bugs

| # | What goes wrong | Where | Confirmed |
|---|---|---|---|
| 1 | Closing the reader while it plays loses your place. The position is saved under an empty address, because `close()` clears the address before the delayed save reads it. Pausing first saves correctly. | `rsvp/overlay.js`, `close()` and `_savePosition()` | Ran it |
| 2 | Pausing highlights the wrong word in the context preview: the next word, not the one on screen. At the end of a sentence it shows the next sentence. The engine advances its position before the current word's time is up. | `rsvp/overlay.js`, `_startLoop()` and `_showContext()` | Ran the engine calls |
| 3 | After you finish an article once, your place is no longer saved until you reopen the reader. The end-of-article code clears the address and never restores it. | `rsvp/overlay.js`, `_startLoop()` | Ran it |
| 4 | The "Settings may be out of date" warning can't appear when the native sync fails. The sync function handles its own error, so the reply is always `{ ok: true }`. | `background.js`, `syncSettingsFromNative()` and the `sync-settings` handler | Ran it |
| 5 | Emoji break when highlighted. `😀` is split into two invalid halves, because the code splits by UTF-16 unit and not by visible character. | `rsvp/focus-point.js`, `splitWordAtFocus()` | Ran it |
| 6 | Sentences that end with a curly closing quote (`done.”`) get no pause, and the next word isn't treated as a sentence start. Straight quotes work. Many published articles use curly quotes. | `rsvp/word-processor.js`, `SENTENCE_END_RE` | Ran it |
| 7 | A comma followed by a closing quote (`hello,"`) gets no pause, though a full stop in the same place does. | `rsvp/word-processor.js`, `calculateDelay()` | Ran it |
| 8 | Left and right arrow keys can't move the reading-position slider. The code checks whether the slider has focus, but the closed shadow root hides that, so the keys always jump by sentence. | `rsvp/overlay.js`, `_boundKeyHandler` | Read it |
| 9 | On macOS, the "Settings Sync Unavailable" message gives the iOS path (Settings → Apps → SpeedReader). | `Views/SettingsView.swift` | Read it |
| 10 | Safari 27.3's [Adaptive Dark Mode](https://webkit.org/blog/18541/introducing-adaptive-dark-mode/) recolors the reader, so the paper you chose isn't the one you see. The likely cause is that the reader never declares its color scheme; WebKit documents `color-scheme: light only` as the way for an element to opt out. A fix isn't tested yet. Filed as [speed-reader#67](https://github.com/chriscantu/speed-reader/issues/67). | `rsvp/overlay.css`, the `:host([data-paper=...])` rules | Seen by the user in Safari; cause found by reading |
| 11 | In a short browser window, the reader's card runs past the top and bottom edges and can't be scrolled, so some controls can't be reached. The card has no height limit. | `rsvp/overlay.css`, `.sr-card` | Seen in the Blood version, which uses the same stylesheet |

## Questions, not clear bugs

| # | Behavior | Where | Confirmed |
|---|---|---|---|
| Q1 | With 2 or 3 words per flash, the punctuation pause multiplies the whole group's time, not just the last word's. Three words at 300 wpm take 900 ms, not 700 ms. | `rsvp/state-machine.js`, `tick()` | Ran it |
| Q2 | Closing punctuation before a quote shifts the focus letter: `cat.` highlights `c`, `cat."` highlights `a`. | `rsvp/focus-point.js` | Ran it |
| Q3 | Abbreviations such as `Dr.` count as the end of a sentence. | `rsvp/word-processor.js` | Ran it |
| Q4 | Speed changes made in the reader aren't saved, but text size changes are. | `rsvp/overlay.js` | Read it |
| Q5 | The walkthrough's sample highlights the `i` in "quick". The reader highlights the `u`. | `StylizedDiagrams/RSVPOverlayPreview.swift` | Read it |
| Q6 | An app window that's already open doesn't show changes made in the reader until it's reopened. | `Models/Settings.swift` | Read it |
| Q7 | The "Settings Sync Unavailable" warning may rarely appear, because macOS may not report a missing permission the way the code expects. | `Models/Settings.swift` | Suspected only |
| Q8 | With 2 or 3 words per flash, raising the text size stops making the words bigger, though the size setting goes to 96px. The reader's card is at most 520px wide, and each group is shrunk separately to fit. Long groups therefore look smaller than short ones, and the size can jump from flash to flash. Reported by the user during the baseline check. | `rsvp/overlay.css` (`.sr-card`), `rsvp/overlay.js` (`_scaleWordToFit()`) | Reported by the user. Measured in Chrome: this repo and the installed app sized text identically in 4 fonts, and long groups stopped growing at 25 to 49px while short ones reached 96px. In Safari the user confirmed that the setting reaches 96px in the test app too |
| Q9 | Some Safari tests step through many words and can't finish in Bun's default 5 seconds. When one times out, Bun then refuses to load later test files, so they silently don't run. The Blood port's Safari targets use a 2-minute limit. | `Makefile`, `test-regression` | Seen in the Blood test run; not yet confirmed on the original engine. The original repo tracks a related Bun problem as speed-reader#60 |
| Q10 | The Safari test "open, play, close, re-open works cleanly" expects the reader to reopen at the first word. It was written on 2026-04-04; saved reading positions, added on 2026-04-06, make the reader reopen where you left off. | `tests/regression/10-re-toggle.test.js` | Confirmed: fails on the original engine (reopened at word 203) and on Blood |
