// Same interface as the original rsvp/focus-point.js, with the focus rule in Blood.
import { engine, withText } from './engine-loader.js';

export function calculateFocusPoint(word) {
  return withText(word, (pointer, length) => engine.focus_index(pointer, length) >>> 0);
}

export function splitWordAtFocus(word) {
  if (!word) return { before: '', focus: '', after: '' };
  const focusIndex = calculateFocusPoint(word);
  return {
    before: word.slice(0, focusIndex),
    focus: word[focusIndex],
    after: word.slice(focusIndex + 1),
  };
}
