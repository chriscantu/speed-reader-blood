// Feeds the same random input to the original JavaScript and the Blood port. Runs without the
// redirect, so each import really is the version it names.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as originalFocus from '../../SpeedReader/SpeedReaderExtension/Resources/rsvp/focus-point.js';
import * as originalWords from '../../SpeedReader/SpeedReaderExtension/Resources/rsvp/word-processor.js';
import * as originalChunks from '../../SpeedReader/SpeedReaderExtension/Resources/rsvp/chunk-builder.js';
import * as originalSettings from '../../SpeedReader/SpeedReaderExtension/Resources/rsvp/settings-defaults.js';
import * as originalPlayback from '../../SpeedReader/SpeedReaderExtension/Resources/rsvp/state-machine.js';
import * as bloodFocus from '../../blood/web/focus-point.js';
import * as bloodWords from '../../blood/web/word-processor.js';
import * as bloodChunks from '../../blood/web/chunk-builder.js';
import * as bloodSettings from '../../blood/web/settings-defaults.js';
import * as bloodPlayback from '../../blood/web/state-machine.js';
import { engine } from '../../blood/web/engine-loader.js';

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

// Each entry picks a random action. Running it on a machine returns what the action returned.
const ACTIONS = {
  play: () => (machine) => machine.play(),
  pause: () => (machine) => machine.pause(),
  togglePlayPause: () => (machine) => machine.togglePlayPause(),
  tick: () => (machine) => machine.tick(),
  prevSentence: () => (machine) => machine.prevSentence(),
  nextSentence: () => (machine) => machine.nextSentence(),
  seekTo: (random) => {
    const target = pick(random, [-1, 0, 2.5, NaN, undefined, 1e9, Math.floor(random() * 60)]);
    return (machine) => machine.seekTo(target);
  },
  adjustWpm: (random) => {
    const delta = pick(random, [-25, 25, 1000, -1000, 0.5]);
    return (machine) => machine.adjustWpm(delta);
  },
  rebuildChunks: (random) => {
    const size = pick(random, [0, 1, 2, 3, 4, 1.5, undefined]);
    return (machine) => machine.rebuildChunks(size);
  },
  setChunkIndex: (random) => {
    const position = random();
    return (machine) => { machine.chunkIndex = Math.round(position * machine.chunks.length); };
  },
  setWpm: (random) => {
    const wpm = pick(random, [100, 333, 600, 250.5]);
    return (machine) => { machine.wpm = wpm; };
  },
  setPlaying: (random) => {
    const isPlaying = random() < 0.8;
    return (machine) => { machine.isPlaying = isPlaying; };
  },
  setPunctuationPause: (random) => {
    const punctuationPause = random() < 0.5;
    return (machine) => { machine.punctuationPause = punctuationPause; };
  },
};
// Ticks are what the reader does most, so they come up more often.
const ACTION_NAMES = [...Object.keys(ACTIONS), 'tick', 'tick', 'tick', 'tick'];

function visibleState(machine) {
  return {
    chunkIndex: machine.chunkIndex,
    chunkSize: machine.chunkSize,
    isPlaying: machine.isPlaying,
    wpm: machine.wpm,
    punctuationPause: machine.punctuationPause,
    currentIndex: machine.currentIndex,
    timeElapsed: machine.timeElapsed(),
    timeRemaining: machine.timeRemaining(),
    progress: machine.progress(),
    currentDisplay: machine.currentDisplay(),
    currentWord: machine.currentWord(),
    contextSentence: machine.contextSentence(),
  };
}

function openedPair(text, settings) {
  const pair = { blood: new bloodPlayback.RSVPStateMachine(), original: new originalPlayback.RSVPStateMachine() };
  pair.blood.init(text, settings);
  pair.original.init(text, settings);
  return pair;
}

function assertSameArticle({ blood, original }, input) {
  assertSame(blood.words, original.words, input);
  assertSame(blood.chunks, original.chunks, input);
}

const longArticle = (wordCount) =>
  Array.from({ length: wordCount }, (_, i) => (i % 12 === 11 ? 'end.' : `word${i}`)).join(' ');

describe('playback', () => {
  it('behaves the same through 200 random actions on 300 random articles', () => {
    const random = createRandom(SEED);
    for (let article = 0; article < 300; article++) {
      const text = randomText(random, TEXT_PARTS, 200);
      const settings = { chunkSize: pick(random, [1, 2, 3, undefined]), wpm: pick(random, [100, 250, 600, undefined]) };
      const pair = openedPair(text, settings);
      const steps = [];
      const input = { text, settings, steps };
      assertSameArticle(pair, input);
      for (let step = 0; step < 200; step++) {
        const name = pick(random, ACTION_NAMES);
        steps.push(name);
        const action = ACTIONS[name](random);
        assertSame(action(pair.blood), action(pair.original), input);
        assertSame(visibleState(pair.blood), visibleState(pair.original), input);
        if (name === 'rebuildChunks') assertSameArticle(pair, input);
      }
    }
  });

  it('keeps earlier readers correct when a long article grows the memory', () => {
    const early = openedPair('One two three. Four five six.', { chunkSize: 2 });
    const bytesBefore = engine.memory.buffer.byteLength;
    const long = openedPair(longArticle(200_000), { chunkSize: 3 });
    assert.ok(engine.memory.buffer.byteLength > bytesBefore, 'The article did not grow the memory');
    assertSame(visibleState(early.blood), visibleState(early.original), 'the early reader');
    for (const pair of [early, long]) {
      pair.blood.play();
      pair.original.play();
      for (let i = 0; i < 5; i++) assertSame(pair.blood.tick(), pair.original.tick(), `tick ${i}`);
    }
    assert.strictEqual(long.blood.words.length, long.original.words.length);
  });

  it('stops using more memory when many articles are opened', () => {
    const machine = new bloodPlayback.RSVPStateMachine();
    const text = longArticle(50_000);
    const openTimes = (count) => {
      for (let i = 0; i < count; i++) machine.init(text, { chunkSize: 2 });
      return engine.memory.buffer.byteLength;
    };
    const settledBytes = openTimes(5);
    assert.strictEqual(openTimes(50), settledBytes);
  });
});
