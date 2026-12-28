// Feeds the same random input to the original JavaScript and the Blood port. Runs without the
// redirect, so each import really is the version it names.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as originalFocus from '../../SpeedReader/SpeedReaderExtension/Resources/rsvp/focus-point.js';
import * as bloodFocus from '../../blood/web/focus-point.js';

const SEED = 494;
const LETTERS = [...'abcdefghijklmnopqrstuvwxyzABCXYZ0123456789'];
const PUNCTUATION = [...'.,!?;:()[]"\'»«”’…-—}{'];
const UNUSUAL = ['😀', '👍🏽', '\ud83d', '\ude00', 'e\u0301', '漢', 'ß'];
const WORD_PARTS = [...LETTERS, ...LETTERS, ...PUNCTUATION, ...UNUSUAL];

// mulberry32: a small seeded generator, so a failure can be reproduced.
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

const pick = (random, items) => items[Math.floor(random() * items.length)];

function randomText(random, parts, maxParts) {
  return Array.from({ length: Math.floor(random() * (maxParts + 1)) }, () => pick(random, parts)).join('');
}

function assertSame(actual, expected, input) {
  assert.deepStrictEqual(actual, expected, `Blood differs from the original for ${JSON.stringify(input)}`);
}

describe('focus letter', () => {
  it('matches the original on 20,000 random words', () => {
    const random = createRandom(SEED);
    for (let i = 0; i < 20_000; i++) {
      const word = randomText(random, WORD_PARTS, 24);
      const focus = bloodFocus.calculateFocusPoint(word);
      if (focus !== originalFocus.calculateFocusPoint(word)) {
        assertSame(focus, originalFocus.calculateFocusPoint(word), word);
      }
      assertSame(bloodFocus.splitWordAtFocus(word), originalFocus.splitWordAtFocus(word), word);
    }
  });
});
