// Same interface as the original rsvp/word-processor.js, with the splitting rules in Blood.
import { engine, createRecords, releaseRecords, withText } from './engine-loader.js';

export const WORD_BYTES = 16;
export const WORD_FIELDS = 4;

// Splits text into word records, which the caller must release.
export function splitWords(text) {
  // Every word but the last is followed by a space, so this always has room.
  const capacity = Math.ceil(text.length / 2);
  return createRecords(capacity * WORD_BYTES, (wordsPointer) =>
    withText(text, (pointer, length) => engine.split_words(pointer, length, wordsPointer, capacity) >>> 0));
}

// Turns word records into the original's word objects.
export function readWords(text, { pointer, count }) {
  const fields = new Uint32Array(engine.memory.buffer, pointer, count * WORD_FIELDS);
  return Array.from({ length: count }, (_, index) => {
    const [start, end, sentenceStart] = fields.subarray(index * WORD_FIELDS);
    return { text: text.slice(start, end), index, sentenceStart: sentenceStart === 1 };
  });
}

export function processText(text) {
  if (!text) return [];
  const wordRecords = splitWords(text);
  try {
    return readWords(text, wordRecords);
  } finally {
    releaseRecords(wordRecords);
  }
}

export function calculateDelay(word, baseDelay) {
  if (!word) return baseDelay;
  return withText(word, (pointer, length) => engine.word_delay(pointer, length, baseDelay));
}

export function wpmToDelay(wpm) {
  return engine.wpm_to_delay(wpm);
}
