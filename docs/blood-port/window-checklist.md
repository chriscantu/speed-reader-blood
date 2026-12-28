# App window checklist

These checks are done by hand in the Blood version of the SpeedReader app. They replace the Swift app's
14 UI tests, which can't run against Blood, and cover what only a person can judge.

## How to open the app

Quit the app with Command-Q before each command, because a running app ignores launch options.

```fish
set app "build/blood-app/SpeedReader Blood.app"
open $app                                              # as saved
open $app --args -sr_onboardingPhase enableExtension   # as a first launch
open $app --args -sr_onboardingPhase completed         # with setup finished
```

The option replaces the saved setup step for that launch only. The Swift UI tests use the same option.
`defaults write` doesn't work here, because macOS blocks the terminal from the app's settings.

## The 9 macOS UI tests

| # | Swift test | Open as | Check | Result |
|---|---|---|---|---|
| 1 | `testOnboardingSheetAppears` | First launch | The setup screen appears | Passed |
| 2 | `testMacOSShowsOpenSafariSettingsButton` | First launch | "Open Safari Settings" is there | Passed. It opened Safari's extension settings |
| 3 | `testMacOSShowsInstructionRows` | First launch | The first step says "Click Safari → Settings" | Passed |
| 4 | `testPhase1DoneTransitionsToWalkthroughThenDismisses` | First launch | "Done — show me how to use it", then "Skip", leads to the settings | Not run in this order |
| 5 | `testWalkthroughShowsAllFourSteps` | First launch | "Next" goes through all four steps, and "Got it" leads to the settings | Passed |
| 6 | `testWalkthroughSkipButtonDismisses` | First launch | "Skip" on step 1 leads to the settings | Not run in this order |
| 7 | `testWalkthroughBackButtonNavigatesBackward` | First launch | "Next" then "Back" returns to step 1 | Passed |
| 8 | `testHowToUseButtonReplaysWalkthrough` | Setup finished | "How to Use in Safari" opens the walkthrough, and "Skip" returns | Passed |
| 9 | `testOnboardingDoesNotAppearWhenAlreadyCompleted` | Setup finished | The app opens on the settings | Passed |

Checks 4 and 6 are the same steps, so one run covers both.

The 5 iOS tests are left out, because the port is for macOS only:
`testIOSShowsOpenSettingsAppButton`, `testIOSInstructionsMentionBackNavigation`,
`testIOSInstructionsGuideThroughSafariExtensions`, `testIOSShowsHelperText` and
`testIOSTapOpenSettingsOpensSettingsApp`.

## Settings travel both ways

| # | Check | Result |
|---|---|---|
| 10 | Change the speed and paper in the window. Reload a page in Safari and open the reader. It uses both | Passed for the font, words per flash and text size |
| 11 | Change the text size in the reader. Quit the window and open it again. It shows the new size | Not run on the finished window. The prototype passed |

## VoiceOver

Turn VoiceOver on or off with Command-F5. Move with Control-Option-Right Arrow.

| # | Screen | Listen for | Result |
|---|---|---|---|
| 12 | Setup | The heading, all four steps, both buttons | Not run |
| 13 | Walkthrough | "Step 1 of 4", each title and text, one description for each picture | Not run |
| 14 | Settings | A name and value for every slider, switch and menu, and the + and − buttons | Not run |
