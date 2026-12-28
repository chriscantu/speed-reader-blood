import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { START_READER_COUNT, READ_READER_COUNT } from './reader-count.js';

// Runs the page scripts against a page where some number of SpeedReaders answer each query.
function countOnPageWith(readers) {
  const listeners = [];
  const page = {
    addEventListener: (_, listener) => listeners.push(listener),
    postMessage: (data) => [...listeners].forEach((listener) => listener({ data })),
  };
  for (let i = 0; i < readers; i++) {
    page.addEventListener('message', ({ data }) => {
      if (data.type === 'speedreader-test-query') page.postMessage({ type: 'speedreader-test-result' });
    });
  }
  new Function('window', START_READER_COUNT)(page);
  return new Function('window', `return ${READ_READER_COUNT}`)(page);
}

describe('reader count', () => {
  it('counts every SpeedReader that answers', () => {
    assert.deepStrictEqual([0, 1, 2].map(countOnPageWith), [0, 1, 2]);
  });
});
