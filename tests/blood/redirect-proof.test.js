// Proves that the original paths load the Blood wrappers. Without this, a broken redirect would
// let the original JavaScript pass its own tests and look like a successful port.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { REDIRECTED_MODULES } from './ported-modules.js';

describe('redirect to the Blood wrappers', () => {
  for (const name of REDIRECTED_MODULES) {
    it(`loads the wrapper for ${name}`, async () => {
      const original = await import(`../../SpeedReader/SpeedReaderExtension/Resources/rsvp/${name}.js`);
      const wrapper = await import(`../../blood/web/${name}.js`);
      const functionNames = Object.keys(wrapper).filter((key) => typeof wrapper[key] === 'function');
      assert.ok(functionNames.length > 0);
      for (const functionName of functionNames) {
        assert.strictEqual(original[functionName], wrapper[functionName]);
      }
    });
  }
});
