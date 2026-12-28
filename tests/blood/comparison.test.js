// Feeds the same random input to the original JavaScript and the Blood port. Runs without the
// redirect, so each import really is the version it names.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as originalFocus from '../../SpeedReader/SpeedReaderExtension/Resources/rsvp/focus-point.js';
import * as originalWords from '../../SpeedReader/SpeedReaderExtension/Resources/rsvp/word-processor.js';
import * as originalChunks from '../../SpeedReader/SpeedReaderExtension/Resources/rsvp/chunk-builder.js';
import * as originalSettings from '../../SpeedReader/SpeedReaderExtension/Resources/rsvp/settings-defaults.js';
import * as bloodFocus from '../../blood/web/focus-point.js';
import * as bloodWords from '../../blood/web/word-processor.js';
import * as bloodChunks from '../../blood/web/chunk-builder.js';
import * as bloodSettings from '../../blood/web/settings-defaults.js';

const SEED = 494;
const LETTERS = [...'abcdefghijklmnopqrstuvwxyzABCXYZ0123456789'];
const PUNCTUATION = [...'.,!?;:()[]"\'»«”’…-—}{'];
const UNUSUAL = ['😀', '👍🏽', '\ud83d', '\ude00', 'e\u0301', '漢', 'ß'];
const WORD_PARTS = [...LETTERS, ...LETTERS, ...PUNCTUATION, ...UNUSUAL];
// Everything JavaScript's \s matches, then characters that look like spaces but aren't in it.
const SPACES = [...' \t\n\v\f\r\u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'];
const NOT_SPACES = [...'\u200b\u180e\u0085\u2060\u00ad'];
const TEXT_PARTS = [...WORD_PARTS, ...SPACES, ...NOT_SPACES];
// Mostly sentence-ending marks, to exercise the brackets and quotes rule.
const ENDING_PARTS = [...'ab.!?.!?[]()"\'»)}],:;”'];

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

describe('words', () => {
  it('splits 2,000 random texts the same way', () => {
    const random = createRandom(SEED);
    for (let i = 0; i < 2_000; i++) {
      const text = randomText(random, TEXT_PARTS, 200);
      assertSame(bloodWords.processText(text), originalWords.processText(text), text);
    }
  });

  it('gives 20,000 random words the same delay', () => {
    const random = createRandom(SEED);
    for (let i = 0; i < 20_000; i++) {
      const word = randomText(random, i % 2 === 0 ? ENDING_PARTS : WORD_PARTS, 10);
      for (const baseDelay of [100, 240]) {
        const delay = bloodWords.calculateDelay(word, baseDelay);
        const expected = originalWords.calculateDelay(word, baseDelay);
        if (delay !== expected) assertSame(delay, expected, word);
      }
    }
  });

  it('converts every speed to the same delay', () => {
    for (let wpm = 0; wpm <= 1_000; wpm++) {
      assertSame(bloodWords.wpmToDelay(wpm), originalWords.wpmToDelay(wpm), wpm);
    }
  });
});

describe('chunks', () => {
  it('groups the words of 2,000 random texts the same way', () => {
    const random = createRandom(SEED);
    for (let i = 0; i < 2_000; i++) {
      const text = randomText(random, TEXT_PARTS, 200);
      const words = originalWords.processText(text);
      for (const chunkSize of [1, 2, 3]) {
        const chunks = bloodChunks.buildChunks(words, chunkSize);
        assertSame(chunks, originalChunks.buildChunks(words, chunkSize), { text, chunkSize });
        if (chunks.length > 0) assert.strictEqual(chunks[0].words[0], words[0]);
      }
    }
  });
});

describe('settings', () => {
  const isFunction = (name) => typeof originalSettings[name] === 'function';

  it('has the same exports and constants', () => {
    const names = Object.keys(originalSettings).sort();
    assert.deepStrictEqual(Object.keys(bloodSettings).sort(), names);
    for (const name of names.filter((candidate) => !isFunction(candidate))) {
      assertSame(bloodSettings[name], originalSettings[name], name);
    }
  });

  it('limits and validates every kind of value the same way', () => {
    const values = [
      undefined, null, '', '300', 'center', 'black', {}, [], true,
      NaN, Infinity, -Infinity, -1, -0.5, 0, 0.5, 1.5, 2, 2.5, 3.5, 24, 42.5, 96, 100, 250.5, 600, 1e9,
    ];
    for (const name of Object.keys(originalSettings).filter(isFunction)) {
      for (const value of values) {
        assertSame(bloodSettings[name](value), originalSettings[name](value), `${name}(${String(value)})`);
      }
    }
  });
});
