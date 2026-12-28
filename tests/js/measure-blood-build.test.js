import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { median } from '../../scripts/measure-blood-build.ts';

describe('median', () => {
  it('returns the middle value without depending on order', () => {
    assert.strictEqual(median([9, 1, 10, 2, 3]), 3);
  });

  it('averages the two middle values of an even count', () => {
    assert.strictEqual(median([4, 1, 3, 2]), 2.5);
  });
});
