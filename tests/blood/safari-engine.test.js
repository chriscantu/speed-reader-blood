// Checks the engine and settings before a regression run, so its results can be trusted.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { setupTestPage, ensureOverlayOpen, execJS, queryState } from '../regression/helpers.js';
import { START_READER_COUNT, READ_READER_COUNT } from './reader-count.js';

// Long enough for every SpeedReader on the page to answer.
const ANSWER_TIME_MS = 1000;

const expected = process.env.EXPECT_ENGINE;

describe('Safari engine', () => {
  it('is the one this run expects', async () => {
    assert.ok(['blood', 'javascript'].includes(expected), 'Set EXPECT_ENGINE to blood or javascript');
    await setupTestPage();
    await ensureOverlayOpen();
    const marker = execJS("document.documentElement.getAttribute('data-speedreader-engine') || ''");
    assert.strictEqual(marker, expected === 'blood' ? 'blood' : '');
  });

  it('is the only SpeedReader turned on', async () => {
    execJS(START_READER_COUNT);
    await sleep(ANSWER_TIME_MS);
    assert.strictEqual(Number(execJS(READ_READER_COUNT)), 1,
      'Turn on only one SpeedReader in Safari, reload, then run this again');
  });

  it('is not the installed App Store version', async () => {
    // Version 1.1.1 predates paper colors, so its reader never reports one.
    const { paper } = await queryState();
    assert.ok(paper, 'The installed SpeedReader answered. Turn it off in Safari, reload, then run this again');
  });

  it('starts with the settings the regression tests assume', async () => {
    const { chunkSize, alignment } = await queryState();
    assert.strictEqual(chunkSize, 1, 'Set words per flash to 1 in the test app, then run this again');
    assert.strictEqual(alignment, 'orp', 'Set alignment to the focus letter in the test app, then run this again');
  });
});
