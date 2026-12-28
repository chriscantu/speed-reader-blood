# Original app tests, translated to Blood

The app's 87 Swift unit tests can't run against Blood, so the ones that cover moved behavior were
translated. They keep their Swift names and live in `blood/app/*_tests.blood`. Run them with
`make test-blood-window`.

This is weaker evidence than the reading engine's original tests, which run unmodified: here the AI
wrote both the code and the tests. To check most of the tests, the
AI broke the code on purpose and looked for a failing test. The [log](log.md) lists what was caught, what
was missed and what wasn't tried.

| Swift file | Tests | Translated | Left out |
|---|---|---|---|
| `SettingsTests.swift` | 62 | 47 | 15 |
| `OnboardingCoordinatorTests.swift` | 15 | 15 | 0 |
| `OnboardingPhaseTests.swift` | 10 | 9 | 1 |
| **Total** | **87** | **71** | **16** |

## Left out

| Test | Why |
|---|---|
| The 14 tests named `testSaveSettings…` | They cover the Safari extension's Swift code, which doesn't move |
| `testAppGroupUnavailableWithInvalidSuite` | Makes the same check as `testAppGroupAvailableWithInjectedDefaults` |
| `testRecordWalkthroughStep` | Covers iOS only |

The 14 Swift UI tests are covered by a [manual checklist](window-checklist.md) instead.
