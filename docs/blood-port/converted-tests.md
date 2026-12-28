# Original engine tests, converted to Blood

The reading engine's 167 original tests are written in JavaScript. This page says which ones now also
exist as Blood tests, and why the rest don't. All 167 originals still run, unmodified, against the
Blood engine with `make test-blood`. Trust those first: the AI that wrote the port also wrote the
converted tests.

A test can't convert when it checks work that stays in JavaScript. Some converted tests check only the
part that Blood does: for example, the original sets the speed through `init`, and the converted test
calls the speed limit directly.

| Original file | Tests | Converted | Can't convert |
|---|---|---|---|
| `focus-point.test.js` | 13 | 8 | 5 |
| `word-processor.test.js` | 34 | 31 | 3 |
| `chunk-builder.test.js` | 10 | 9 | 1 |
| `settings-defaults.test.js` | 29 | 9 | 20 |
| `state-machine.test.js` | 81 | 56 | 25 |
| **Total** | **167** | **113** | **54** |

## focus-point.test.js

Converted tests are in `blood/engine/converted_focus_tests.blood`.

| Original test | Result |
|---|---|
| calculateFocusPoint: returns 0 for single-character words | Converted |
| calculateFocusPoint: returns 0 for two-character words | Converted |
| calculateFocusPoint: returns 0 for three-character words | Converted |
| calculateFocusPoint: returns index at ~30% for longer words | Converted |
| calculateFocusPoint: calculates correctly for "comprehension" | Converted |
| calculateFocusPoint: calculates correctly for "reading" | Converted |
| calculateFocusPoint: handles words with trailing punctuation by ignoring punctuation | Converted |
| calculateFocusPoint: handles words with trailing period | Converted |
| splitWordAtFocus: splits word into before, focus, after parts | Can't convert. Blood returns a position. JavaScript cuts the word. |
| splitWordAtFocus: splits single-char word correctly | Can't convert. Blood returns a position. JavaScript cuts the word. |
| splitWordAtFocus: splits short word correctly | Can't convert. Blood returns a position. JavaScript cuts the word. |
| splitWordAtFocus: preserves trailing punctuation in after part | Can't convert. Blood returns a position. JavaScript cuts the word. |
| splitWordAtFocus: returns empty parts for empty string | Can't convert. Blood returns a position. JavaScript cuts the word. |

## word-processor.test.js

Converted tests are in `blood/engine/converted_words_tests.blood`.

| Original test | Result |
|---|---|
| processText: splits text into words on whitespace | Converted |
| processText: handles multiple spaces between words | Converted |
| processText: preserves punctuation attached to words | Converted |
| processText: returns empty array for empty string | Converted |
| processText: returns empty array for whitespace-only string | Converted |
| processText: assigns sequential indices to words | Can't convert. JavaScript adds the index. |
| processText: tracks sentence boundaries at periods | Converted |
| processText: tracks sentence boundaries at question marks | Converted |
| processText: tracks sentence boundaries at exclamation marks | Converted |
| processText: detects sentence boundary when period is followed by brackets | Converted |
| processText: detects sentence boundary when period is followed by closing paren | Converted |
| processText: detects sentence boundary when period is followed by quotes | Converted |
| processText: does not false-positive on abbreviations with brackets | Converted |
| processText: does not detect sentence boundary on bare brackets without punctuation | Converted |
| processText: detects sentence boundary with mixed bracket and quote trailing | Converted |
| calculateDelay: returns base delay for words without punctuation | Converted |
| calculateDelay: returns 1.5x delay for words ending with period | Converted |
| calculateDelay: returns 1.2x delay for words ending with comma | Converted |
| calculateDelay: returns 1.5x delay for words ending with question mark | Converted |
| calculateDelay: returns 1.5x delay for words ending with exclamation mark | Converted |
| calculateDelay: returns 1.2x delay for words ending with semicolon | Converted |
| calculateDelay: returns 1.2x delay for words ending with colon | Converted |
| calculateDelay: returns base delay for empty string | Converted |
| calculateDelay: returns base delay for undefined | Can't convert. Blood numbers can't be text, `null` or `undefined`. JavaScript handles those. |
| calculateDelay: returns base delay for null | Can't convert. Blood numbers can't be text, `null` or `undefined`. JavaScript handles those. |
| calculateDelay: returns 1.5x delay for period followed by brackets | Converted |
| calculateDelay: returns 1.5x delay for question mark followed by closing quote | Converted |
| calculateDelay: returns 1.5x delay for exclamation followed by closing paren | Converted |
| calculateDelay: returns 1.2x delay for mid-word period followed by comma (e.g.) | Converted |
| calculateDelay: returns 1.2x delay for mid-word periods followed by colon (U.S.:) | Converted |
| calculateDelay: returns base delay for bare brackets without punctuation | Converted |
| wpmToDelay: converts 250 WPM to 240ms | Converted |
| wpmToDelay: converts 100 WPM to 600ms | Converted |
| wpmToDelay: converts 600 WPM to 100ms | Converted |

## chunk-builder.test.js

Converted tests are in `blood/engine/converted_chunks_tests.blood`.

| Original test | Result |
|---|---|
| buildChunks > chunkSize = 1: produces one chunk per word | Converted |
| buildChunks > chunkSize = 2: groups words into pairs | Converted |
| buildChunks > chunkSize = 2: handles odd word count with shorter final chunk | Converted |
| buildChunks > chunkSize = 3: groups words into triples | Converted |
| buildChunks > sentence boundaries: breaks chunk at sentence boundary | Converted |
| buildChunks > sentence boundaries: produces single-word chunk when sentence is one word | Converted |
| buildChunks > sentence boundaries: handles sentence boundary at position 2 of a 3-word chunk | Converted |
| buildChunks > edge cases: returns empty array for empty input | Converted |
| buildChunks > edge cases: handles single word | Converted |
| buildChunks > edge cases: chunk words array contains references to original word objects | Can't convert. Checks that JavaScript objects are shared. |

## settings-defaults.test.js

Converted tests are in `blood/engine/converted_limits_tests.blood`.

| Original test | Result |
|---|---|
| clampFontSize: returns value within range unchanged | Converted |
| clampFontSize: clamps below minimum to minimum | Converted |
| clampFontSize: clamps above maximum to maximum | Converted |
| clampFontSize: accepts boundary values | Converted |
| clampFontSize: returns default for NaN | Converted |
| clampFontSize: returns default for non-number input | Can't convert. Blood numbers can't be text, `null` or `undefined`. JavaScript handles those. |
| SETTINGS_KEYS: includes alignment | Can't convert. Text settings stay in JavaScript. |
| SETTINGS_DEFAULTS: defaults alignment to orp | Can't convert. Text settings stay in JavaScript. |
| SETTINGS_DEFAULTS: has a default for every key in SETTINGS_KEYS | Can't convert. Text settings stay in JavaScript. |
| validateAlignment: returns valid alignment values unchanged | Can't convert. Text settings stay in JavaScript. |
| validateAlignment: returns default for invalid string | Can't convert. Text settings stay in JavaScript. |
| validateAlignment: returns default for non-string input | Can't convert. Text settings stay in JavaScript. |
| validateAlignment: returns default for empty string | Can't convert. Text settings stay in JavaScript. |
| validateAlignment: VALID_ALIGNMENTS contains orp and center | Can't convert. Text settings stay in JavaScript. |
| clampChunkSize: returns default for non-number input | Can't convert. Blood numbers can't be text, `null` or `undefined`. JavaScript handles those. |
| clampChunkSize: clamps below minimum to minimum | Converted |
| clampChunkSize: clamps above maximum to maximum | Converted |
| clampChunkSize: accepts boundary values | Converted |
| clampChunkSize: rounds floats to nearest integer | Converted |
| validatePaper: returns valid paper values unchanged | Can't convert. Text settings stay in JavaScript. |
| validatePaper: returns default for invalid string | Can't convert. Text settings stay in JavaScript. |
| validatePaper: returns default for non-string input | Can't convert. Text settings stay in JavaScript. |
| validatePaper: returns default for empty string | Can't convert. Text settings stay in JavaScript. |
| validatePaper: PAPER_DEFAULT is cream | Can't convert. Text settings stay in JavaScript. |
| validatePaper: VALID_PAPERS contains all four papers | Can't convert. Text settings stay in JavaScript. |
| SETTINGS_KEYS includes paper: has paper in key list | Can't convert. Text settings stay in JavaScript. |
| SETTINGS_KEYS includes paper: does not have theme in key list | Can't convert. Text settings stay in JavaScript. |
| SETTINGS_DEFAULTS.paper: defaults paper to cream | Can't convert. Text settings stay in JavaScript. |
| SETTINGS_DEFAULTS.paper: does not include theme key | Can't convert. Text settings stay in JavaScript. |

## state-machine.test.js

Converted tests are in `blood/engine/converted_playback_tests.blood`.

| Original test | Result |
|---|---|
| init: processes text into words and resets state | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| init: clamps wpm below 100 to 100 | Converted |
| init: clamps wpm above 600 to 600 | Converted |
| init: accepts valid wpm | Converted |
| init: defaults wpm to 250 | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| init: returns empty words for empty text | Converted |
| init: resets state on re-init | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| play: sets isPlaying to true | Converted |
| play: resets index to 0 when at end of text | Converted |
| play: does not reset index when in the middle of text | Converted |
| pause: sets isPlaying to false | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| togglePlayPause: plays when paused | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| togglePlayPause: pauses when playing | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| tick: advances currentIndex by 1 | Converted |
| tick: returns delay based on wpm | Converted |
| tick: returns longer delay for punctuation when enabled | Converted |
| tick: returns uniform delay when punctuationPause is disabled | Converted |
| tick: returns done when at last word | Converted |
| tick: returns delay alongside done for last word | Converted |
| tick: returns done when not playing | Converted |
| prevSentence: moves to start of current sentence | Converted |
| prevSentence: moves to previous sentence when at sentence start | Converted |
| prevSentence: stays at 0 when already at beginning | Converted |
| prevSentence: pauses playback | Converted |
| nextSentence: jumps to next sentence boundary | Converted |
| nextSentence: stays put at last sentence | Converted |
| nextSentence: pauses playback | Converted |
| adjustWpm: increments wpm by delta | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| adjustWpm: decrements wpm by delta | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| adjustWpm: clamps at floor of 100 | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| adjustWpm: clamps at ceiling of 600 | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| currentWord: returns split word at current index | Can't convert. Blood returns a position. JavaScript cuts the word. |
| currentWord: returns empty parts when past end | Can't convert. Blood returns a position. JavaScript cuts the word. |
| progress: returns 0% at start | Converted |
| progress: returns 50% at midpoint | Converted |
| progress: returns 100% at end | Converted |
| progress: returns 0% for empty text | Converted |
| seekTo: sets currentIndex to the given value | Converted |
| seekTo: clamps to 0 when given a negative index | Converted |
| seekTo: clamps to last valid index when given index beyond words length | Converted |
| seekTo: pauses playback when seeking | Converted |
| seekTo: works correctly when words array is empty | Converted |
| seekTo: accepts the last valid index without clamping | Converted |
| seekTo: clamps words.length to last valid index | Converted |
| seekTo: ignores NaN index without corrupting state | Can't convert. JavaScript rejects these before calling Blood. |
| seekTo: ignores non-integer index | Can't convert. JavaScript rejects these before calling Blood. |
| seekTo: leaves isPlaying false when already paused | Converted |
| timeElapsed and timeRemaining: returns 0 elapsed and full remaining at start | Converted |
| timeElapsed and timeRemaining: returns correct times at midpoint | Converted |
| timeElapsed and timeRemaining: returns full elapsed and 0 remaining at end | Converted |
| timeElapsed and timeRemaining: updates when wpm changes | Converted |
| timeElapsed and timeRemaining: timeRemaining reaches 0 at end and timeElapsed equals total duration | Converted |
| timeElapsed and timeRemaining: returns 0 for both when words array is empty | Converted |
| contextSentence: returns words in current sentence with highlight index | Converted |
| contextSentence: returns first sentence when at start | Converted |
| contextSentence: returns empty for index past end | Converted |
| chunk mode (chunkSize > 1) > init with chunkSize: builds chunks from words | Converted |
| chunk mode (chunkSize > 1) > init with chunkSize: defaults to chunkSize 1 | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| chunk mode (chunkSize > 1) > tick with chunks: advances chunkIndex by 1 | Converted |
| chunk mode (chunkSize > 1) > tick with chunks: returns delay proportional to words in chunk | Converted |
| chunk mode (chunkSize > 1) > tick with chunks: applies punctuation pause to last word in chunk only | Converted |
| chunk mode (chunkSize > 1) > tick with chunks: applies comma pause (1.2x) to last word in chunk | Converted |
| chunk mode (chunkSize > 1) > tick with chunks: returns done at last chunk | Converted |
| chunk mode (chunkSize > 1) > currentDisplay: returns isChunk false with ORP split for chunkSize 1 | Can't convert. Checks the shape of a JavaScript object. |
| chunk mode (chunkSize > 1) > currentDisplay: returns isChunk true with plain text for chunkSize 2 | Can't convert. Checks the shape of a JavaScript object. |
| chunk mode (chunkSize > 1) > currentDisplay: returns empty display past end | Can't convert. Checks the shape of a JavaScript object. |
| chunk mode (chunkSize > 1) > sentence navigation with chunks: prevSentence jumps to chunk containing previous sentence start | Converted |
| chunk mode (chunkSize > 1) > sentence navigation with chunks: nextSentence jumps to chunk containing next sentence start | Converted |
| chunk mode (chunkSize > 1) > seekTo with chunks: maps word index to correct chunk | Converted |
| chunk mode (chunkSize > 1) > seekTo with chunks: maps word index 0 to chunk 0 | Converted |
| chunk mode (chunkSize > 1) > progress with chunks: reports word-level progress not chunk-level | Converted |
| chunk mode (chunkSize > 1) > timeElapsed and timeRemaining with chunks: computes from word position not chunk position | Converted |
| chunk mode (chunkSize > 1) > contextSentence with chunks: returns highlightRange for multi-word chunk | Converted |
| chunk mode (chunkSize > 1) > contextSentence with chunks: returns single highlightIndex for chunkSize 1 | Can't convert. Checks the shape of a JavaScript object. |
| chunk mode (chunkSize > 1) > rebuildChunks: preserves position when switching from size 1 to 2 | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| chunk mode (chunkSize > 1) > rebuildChunks: preserves position when switching from size 2 to 1 | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| chunk mode (chunkSize > 1) > rebuildChunks: stays at 0 when at start | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| chunk mode (chunkSize > 1) > rebuildChunks: stays near end when at last chunk | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| chunk mode (chunkSize > 1) > rebuildChunks: clamps invalid chunk size | Can't convert. JavaScript handles this step by setting fields or calling several Blood functions. |
| chunk mode (chunkSize > 1) > backward compatibility (chunkSize 1): tick advances same as before | Converted |
| chunk mode (chunkSize > 1) > backward compatibility (chunkSize 1): currentDisplay returns ORP split | Can't convert. Checks the shape of a JavaScript object. |
