// Same interface as the original rsvp/chunk-builder.js, with the grouping rule in Blood.
import { engine, allocate, release } from './engine-loader.js';
import { WORD_BYTES, WORD_FIELDS } from './word-processor.js';

export const CHUNK_BYTES = 8;
const CHUNK_FIELDS = 2;
const SENTENCE_START_FIELD = 2;

// Turns the engine's chunk records into the original's chunk objects.
export function readChunks(words, chunksPointer, count) {
  const records = new Uint32Array(engine.memory.buffer, chunksPointer, count * CHUNK_FIELDS);
  return Array.from({ length: count }, (_, i) => {
    const chunkWords = words.slice(records[i * CHUNK_FIELDS], records[i * CHUNK_FIELDS + 1] + 1);
    return {
      words: chunkWords,
      startIndex: chunkWords[0].index,
      endIndex: chunkWords[chunkWords.length - 1].index,
      text: chunkWords.map((word) => word.text).join(' '),
    };
  });
}

// The grouping rule only looks at where sentences start, so the other fields stay 0.
function writeSentenceStarts(words, wordsPointer) {
  const records = new Uint32Array(engine.memory.buffer, wordsPointer, words.length * WORD_FIELDS);
  records.fill(0);
  words.forEach((word, i) => {
    records[i * WORD_FIELDS + SENTENCE_START_FIELD] = word.sentenceStart ? 1 : 0;
  });
}

export function buildChunks(words, chunkSize) {
  const wordBytes = words.length * WORD_BYTES;
  const chunkBytes = words.length * CHUNK_BYTES;
  const wordsPointer = allocate(wordBytes);
  let chunksPointer = 0;
  try {
    chunksPointer = allocate(chunkBytes);
    writeSentenceStarts(words, wordsPointer);
    const count = engine.build_chunks(wordsPointer, words.length, chunkSize, chunksPointer, words.length) >>> 0;
    return readChunks(words, chunksPointer, count);
  } finally {
    release(chunksPointer, chunkBytes);
    release(wordsPointer, wordBytes);
  }
}
