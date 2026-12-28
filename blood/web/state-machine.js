// Same interface as the original rsvp/state-machine.js, with the playback rules in Blood.
// The engine works on records in its own memory. This class keeps those records, and holds the
// article's text as ordinary objects for the reader to display.
import { engine, allocate, createRecords, releaseRecords, NO_RECORDS } from './engine-loader.js';
import { splitWords, readWords } from './word-processor.js';
import { groupWords, readChunks } from './chunk-builder.js';
import { splitWordAtFocus } from './focus-point.js';
import { WPM_DEFAULT, CHUNK_SIZE_DEFAULT, clampWpm, clampChunkSize } from './settings-defaults.js';

// Byte offsets of the fields in the engine's Playback record.
const PLAYBACK_BYTES = 24;
const WPM = 0;
const CHUNK_INDEX = 8;
const IS_PLAYING = 12;
const PUNCTUATION_PAUSE = 16;
const CHUNK_SIZE = 20;

const RANGE_FIELDS = 4;
const RANGE_BYTES = 16;
const NOTHING_PLAYED = -1;

export class RSVPStateMachine {
  #playback = allocate(PLAYBACK_BYTES);
  #wordRecords = NO_RECORDS;
  #chunkRecords = NO_RECORDS;

  constructor() {
    this.words = [];
    this.chunks = [];
    this.chunkIndex = 0;
    this.chunkSize = CHUNK_SIZE_DEFAULT;
    this.isPlaying = false;
    this.wpm = WPM_DEFAULT;
    this.punctuationPause = true;
  }

  // A new view each time, because views go stale when the engine's memory grows.
  get #fields() {
    return new DataView(engine.memory.buffer, this.#playback, PLAYBACK_BYTES);
  }

  get wpm() { return this.#fields.getFloat64(WPM, true); }
  set wpm(value) { this.#fields.setFloat64(WPM, value, true); }

  get chunkIndex() { return this.#fields.getUint32(CHUNK_INDEX, true); }
  set chunkIndex(value) { this.#fields.setUint32(CHUNK_INDEX, value, true); }

  get chunkSize() { return this.#fields.getUint32(CHUNK_SIZE, true); }
  set chunkSize(value) { this.#fields.setUint32(CHUNK_SIZE, value, true); }

  get isPlaying() { return this.#fields.getUint32(IS_PLAYING, true) === 1; }
  set isPlaying(value) { this.#fields.setUint32(IS_PLAYING, value ? 1 : 0, true); }

  get punctuationPause() { return this.#fields.getUint32(PUNCTUATION_PAUSE, true) === 1; }
  set punctuationPause(value) { this.#fields.setUint32(PUNCTUATION_PAUSE, value ? 1 : 0, true); }

  // The arguments every engine function that reads the article takes first.
  get #article() {
    const { pointer: words, count: wordCount } = this.#wordRecords;
    const { pointer: chunks, count: chunkCount } = this.#chunkRecords;
    return [this.#playback, words, wordCount, chunks, chunkCount];
  }

  init(text, settings = {}) {
    this.#setWords(text ?? '');
    this.#setChunks(settings.chunkSize ?? CHUNK_SIZE_DEFAULT);
    this.chunkIndex = 0;
    this.isPlaying = false;
    this.wpm = clampWpm(settings.wpm ?? WPM_DEFAULT);
    this.punctuationPause = settings.punctuationPause ?? true;
  }

  #setWords(text) {
    const wordRecords = splitWords(text);
    releaseRecords(this.#wordRecords);
    this.#wordRecords = wordRecords;
    this.words = readWords(text, wordRecords);
  }

  #setChunks(requestedSize) {
    const chunkSize = clampChunkSize(requestedSize);
    const chunkRecords = groupWords(this.#wordRecords, chunkSize);
    releaseRecords(this.#chunkRecords);
    this.#chunkRecords = chunkRecords;
    this.chunkSize = chunkSize;
    this.chunks = readChunks(this.words, chunkRecords);
  }

  play() {
    engine.play(this.#playback, this.#chunkRecords.pointer, this.#chunkRecords.count);
  }

  pause() {
    this.isPlaying = false;
  }

  togglePlayPause() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  tick() {
    const delay = engine.tick(...this.#article);
    if (delay === NOTHING_PLAYED) return { done: true };
    return this.isPlaying ? { delay } : { done: true, delay };
  }

  prevSentence() {
    engine.previous_sentence(...this.#article);
  }

  nextSentence() {
    engine.next_sentence(...this.#article);
  }

  // Always pauses before seeking. Callers that want to resume must call play() explicitly.
  seekTo(index) {
    this.pause();
    if (!Number.isInteger(index)) return;
    const found = engine.seek_to(...this.#article, index) === 1;
    if (!found) {
      console.warn('[SpeedReader] seekTo: word index', index, 'did not match any chunk range; falling back to last chunk');
    }
  }

  get currentIndex() {
    return engine.current_word_index(...this.#article) >>> 0;
  }

  // Returns whole seconds (ceil) of estimated elapsed reading time, always >= 0.
  timeElapsed() {
    return engine.seconds_elapsed(...this.#article);
  }

  // Returns whole seconds (ceil) of estimated remaining reading time, always >= 0.
  timeRemaining() {
    return engine.seconds_remaining(...this.#article);
  }

  adjustWpm(delta) {
    this.wpm = clampWpm(this.wpm + delta);
    return this.wpm;
  }

  currentDisplay() {
    const chunk = this.chunks[this.chunkIndex];
    if (!chunk) return { before: '', focus: '', after: '', isChunk: false };
    if (this.chunkSize > 1) return { text: chunk.text, isChunk: true };
    return { ...splitWordAtFocus(chunk.words[0].text), isChunk: false };
  }

  currentWord() {
    const { before, focus, after, isChunk } = this.currentDisplay();
    return isChunk ? { before: '', focus: '', after: '' } : { before, focus, after };
  }

  progress() {
    return {
      percent: engine.progress_percent(...this.#article),
      current: this.currentIndex,
      total: this.words.length,
    };
  }

  // Returns [first word, word after the last, first highlighted, last highlighted], or null at
  // the end of the article.
  #contextRange() {
    const records = createRecords(RANGE_BYTES, (pointer) =>
      engine.context_range(...this.#article, pointer, RANGE_FIELDS));
    const range = [...new Uint32Array(engine.memory.buffer, records.pointer, RANGE_FIELDS)];
    releaseRecords(records);
    return records.count === 1 ? range : null;
  }

  contextSentence() {
    const range = this.#contextRange();
    if (!range) return { words: [], highlightIndex: -1 };
    const [sentenceStart, sentenceEnd, highlightStart, highlightEnd] = range;
    const words = this.words.slice(sentenceStart, sentenceEnd).map((word) => word.text);
    const start = highlightStart - sentenceStart;
    if (this.chunkSize === 1) return { words, highlightIndex: start };
    return { words, highlightRange: { start, end: highlightEnd - sentenceStart } };
  }

  rebuildChunks(newChunkSize) {
    const wordIndex = this.currentIndex;
    this.#setChunks(newChunkSize);
    this.seekTo(wordIndex);
  }
}
