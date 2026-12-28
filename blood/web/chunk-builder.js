// Same interface as the original rsvp/chunk-builder.js, with the grouping rule in Blood.
import { engine, createRecords, releaseRecords } from './engine-loader.js';
import { SENTENCE_START_FIELD, WORD_BYTES, WORD_FIELDS } from './word-processor.js';

const CHUNK_BYTES = 8;
const CHUNK_FIELDS = 2;

// Groups word records into chunk records, which the caller must release.
export function groupWords(wordRecords, chunkSize) {
  const { pointer, count } = wordRecords;
  return createRecords(count * CHUNK_BYTES, (chunksPointer) =>
    engine.build_chunks(pointer, count, chunkSize, chunksPointer, count) >>> 0);
}

// Turns chunk records into the original's chunk objects.
export function readChunks(words, { pointer, count }) {
  const fields = new Uint32Array(engine.memory.buffer, pointer, count * CHUNK_FIELDS);
  const chunks = [];
  for (let i = 0; i < count; i++) {
    const chunkWords = words.slice(fields[i * CHUNK_FIELDS], fields[i * CHUNK_FIELDS + 1] + 1);
    chunks.push({
      words: chunkWords,
      startIndex: chunkWords[0].index,
      endIndex: chunkWords[chunkWords.length - 1].index,
      text: chunkWords.map((word) => word.text).join(' '),
    });
  }
  return chunks;
}

// The grouping rule only looks at where sentences start, so the other fields stay 0.
function writeSentenceStarts(words) {
  return createRecords(words.length * WORD_BYTES, (pointer) => {
    const fields = new Uint32Array(engine.memory.buffer, pointer, words.length * WORD_FIELDS);
    fields.fill(0);
    words.forEach((word, i) => {
      fields[i * WORD_FIELDS + SENTENCE_START_FIELD] = word.sentenceStart ? 1 : 0;
    });
    return words.length;
  });
}

export function buildChunks(words, chunkSize) {
  const wordRecords = writeSentenceStarts(words);
  let chunkRecords;
  try {
    chunkRecords = groupWords(wordRecords, chunkSize);
    return readChunks(words, chunkRecords);
  } finally {
    if (chunkRecords) releaseRecords(chunkRecords);
    releaseRecords(wordRecords);
  }
}
