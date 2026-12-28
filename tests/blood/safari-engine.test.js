// Checks which engine Safari is running, so a regression run can't pass against the wrong one.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { setupTestPage, ensureOverlayOpen, execJS } from '../regression/helpers.js';

const expected = process.env.EXPECT_ENGINE;

describe('Safari engine', () => {
  it('is the one this run expects', async () => {
    assert.ok(['blood', 'javascript'].includes(expected), 'Set EXPECT_ENGINE to blood or javascript');
    await setupTestPage();
    await ensureOverlayOpen();
    const marker = execJS("document.documentElement.getAttribute('data-speedreader-engine') || ''");
    assert.strictEqual(marker, expected === 'blood' ? 'blood' : '');
  });
});
