import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../../blood/web/engine-loader.js';

describe('loadEngine', () => {
  it('fails with a clear error when the engine file is missing', async () => {
    const missing = new URL('./no-such-file.wasm', import.meta.url);
    await assert.rejects(loadEngine(missing), (error) => {
      assert.match(error.message, /^Could not load the Blood reading engine/);
      assert.ok(error.cause);
      return true;
    });
  });

  it('fails with a clear error when the file is not WebAssembly', async () => {
    const notWasm = new URL('./redirect.js', import.meta.url);
    await assert.rejects(loadEngine(notWasm), /^Error: Could not load the Blood reading engine/);
  });
});
