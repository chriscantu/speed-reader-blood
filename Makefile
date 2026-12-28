.PHONY: test-js test-swift test-all lint-js lint-swift lint-all ci test-regression test-regression-baseline test-regression-blood build-blood-engine test-blood setup-blood-window build-blood-window test-blood-window

test-js:
	bun test tests/js/*.test.js

test-swift:
	xcodebuild test \
		-project SpeedReader/SpeedReader.xcodeproj \
		-scheme SpeedReader \
		-destination 'platform=macOS' \
		-quiet

test-all: test-js test-swift

lint-js:
	npx eslint .

lint-swift:
	swiftlint --strict

lint-all: lint-js lint-swift

ci: lint-all test-all

test-regression:
	bun test tests/regression/*.test.js

# Check which engine Safari runs before trusting the regression results. Some regression tests
# step through many words, which takes longer than Bun's default limit of 5 seconds.
SAFARI_TESTS = bun test --timeout 120000 tests/regression/*.test.js

test-regression-baseline:
	EXPECT_ENGINE=javascript bun test tests/blood/safari-engine.test.js
	$(SAFARI_TESTS)

test-regression-blood:
	EXPECT_ENGINE=blood bun test tests/blood/safari-engine.test.js
	$(SAFARI_TESTS)

# Original test files whose module is ported. Add one as each module moves to Blood.
BLOOD_PORTED_TESTS = tests/js/focus-point.test.js tests/js/word-processor.test.js \
	tests/js/chunk-builder.test.js tests/js/settings-defaults.test.js \
	tests/js/state-machine.test.js

build-blood-engine:
	cd blood/engine && blood build reading_engine --target wasm32-unknown-unknown --emit cdylib -o ../web/engine.wasm

test-blood: build-blood-engine
	cd blood/engine && blood test
	bun test --preload ./tests/blood/redirect.js $(BLOOD_PORTED_TESTS) tests/blood/redirect-proof.test.js
	bun test tests/blood/comparison.test.js tests/blood/engine-loader.test.js tests/blood/reader-count.test.js

setup-blood-window:
	bun run scripts/setup-blood-ui.ts

build-blood-window: setup-blood-window
	mkdir -p build/blood-window
	cd build/blood-workspace && blood build speedreader.main -o ../blood-window/SpeedReader

test-blood-window: setup-blood-window
	bun test tests/blood/setup-blood-ui.test.ts
	cd build/blood-workspace && blood test apps/speedreader
