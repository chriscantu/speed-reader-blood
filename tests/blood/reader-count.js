// Page scripts that count how many SpeedReaders are on. Each one answers the same query, and the
// shared queryState keeps only the first answer, so it can't tell when a second one is on.
export const START_READER_COUNT = `
  window.srReaderCount = 0;
  window.addEventListener('message', function (event) {
    if (event.data && event.data.type === 'speedreader-test-result') window.srReaderCount += 1;
  });
  window.postMessage({ type: 'speedreader-test-query' }, '*');
`;
export const READ_READER_COUNT = 'window.srReaderCount';
