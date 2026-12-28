// Same interface as the original rsvp/word-processor.js, with the splitting rules in Blood.
import { engine, allocate, release, withText } from './engine-loader.js';

export const WORD_BYTES = 16;
export const WORD_FIELDS = 4;

// Every word but the last is followed by a space, so this always has room.
export const maxWordCount = (text) => Math.ceil(text.length / 2);

// Turns the engine's word records into the original's word objects.
export function readWords(text, wordsPointer, count) {
  const records = new Uint32Array(engine.memory.buffer, wordsPointer, count * WORD_FIELDS);
  return Array.from({ length: count }, (_, index) => {
    const [start, end, sentenceStart] = records.subarray(index * WORD_FIELDS);
    return { text: text.slice(start, end), index, sentenceStart: sentenceStart === 1 };
  });
}

export function processText(text) {
  if (!text) return [];
  const capacity = maxWordCount(text);
  const wordsPointer = allocate(capacity * WORD_BYTES);
  try {
    const count = withText(text, (pointer, length) =>
      engine.split_words(pointer, length, wordsPointer, capacity) >>> 0);
    return readWords(text, wordsPointer, count);
  } finally {
    release(wordsPointer, capacity * WORD_BYTES);
  }
}

export function calculateDelay(word, baseDelay) {
  if (!word) return baseDelay;
  return withText(word, (pointer, length) => engine.word_delay(pointer, length, baseDelay));
}

export function wpmToDelay(wpm) {
  return engine.wpm_to_delay(wpm);
}
