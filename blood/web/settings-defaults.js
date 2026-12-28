// Same interface as the original rsvp/settings-defaults.js. The number limits live in Blood;
// names of papers, fonts and alignments stay here, because they never reach the engine.
import { engine } from './engine-loader.js';

export const WPM_MIN = engine.wpm_min();
export const WPM_MAX = engine.wpm_max();
export const WPM_DEFAULT = engine.wpm_default();
export const FONT_SIZE_DEFAULT = engine.font_size_default();
export const FONT_SIZE_MIN = engine.font_size_min();
export const FONT_SIZE_MAX = engine.font_size_max();
export const FONT_SIZE_STEP = engine.font_size_step();
export const CHUNK_SIZE_DEFAULT = engine.chunk_size_default();
export const CHUNK_SIZE_MIN = engine.chunk_size_min();
export const CHUNK_SIZE_MAX = engine.chunk_size_max();
export const ALIGNMENT_DEFAULT = 'orp';
export const VALID_ALIGNMENTS = ['orp', 'center'];

export const PAPER_DEFAULT = 'cream';
export const VALID_PAPERS = ['white', 'cream', 'slate', 'black'];

export const SETTINGS_KEYS = [
  'wpm', 'font', 'paper', 'fontSize', 'punctuationPause', 'alignment', 'chunkSize',
];

export const SETTINGS_DEFAULTS = {
  wpm: WPM_DEFAULT,
  font: 'system',
  paper: PAPER_DEFAULT,
  fontSize: FONT_SIZE_DEFAULT,
  punctuationPause: true,
  alignment: ALIGNMENT_DEFAULT,
  chunkSize: CHUNK_SIZE_DEFAULT,
};

// WebAssembly would turn null into 0 and '300' into 300; the original rejects both.
const numberOrNaN = (value) => (typeof value === 'number' ? value : NaN);

export function clampWpm(value) {
  return engine.clamp_wpm(numberOrNaN(value));
}

export function clampFontSize(value) {
  return engine.clamp_font_size(numberOrNaN(value));
}

export function clampChunkSize(value) {
  return engine.clamp_chunk_size(numberOrNaN(value));
}

export function validateAlignment(value) {
  return VALID_ALIGNMENTS.includes(value) ? value : ALIGNMENT_DEFAULT;
}

export function validatePaper(value) {
  return VALID_PAPERS.includes(value) ? value : PAPER_DEFAULT;
}
