.PHONY: test-js test-swift test-all lint-js lint-swift lint-all ci test-regression test-regression-baseline test-regression-blood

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

# Check which engine Safari runs before trusting the regression results.
test-regression-baseline:
	EXPECT_ENGINE=javascript bun test tests/blood/safari-engine.test.js
	$(MAKE) test-regression

test-regression-blood:
	EXPECT_ENGINE=blood bun test tests/blood/safari-engine.test.js
	$(MAKE) test-regression
