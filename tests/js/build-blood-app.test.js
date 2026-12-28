import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseArguments, renameIdentifiers, patchManifest } from '../../scripts/build-blood-app.ts';

describe('renameIdentifiers', () => {
  it('renames the app and extension IDs', () => {
    assert.strictEqual(
      renameIdentifiers('com.chriscantu.SpeedReader.SpeedReaderExtension', 'blood'),
      'com.chriscantu.SpeedReaderBlood.SpeedReaderExtension',
    );
  });

  it('never leaves the real settings store', () => {
    assert.strictEqual(
      renameIdentifiers('group.com.speedreader.shared', 'baseline'),
      '4AKSB2RDBU.com.chriscantu.SpeedReaderBaseline',
    );
  });
});

describe('patchManifest', () => {
  it('names the extension and lists added files without changing its input', () => {
    const manifest = {
      name: 'SpeedReader',
      web_accessible_resources: [{ resources: ['overlay.js'], matches: ['<all_urls>'] }],
    };
    const patched = patchManifest(manifest, 'blood', ['engine-loader.js', 'engine.wasm']);
    assert.strictEqual(patched.name, 'SpeedReader Blood');
    assert.deepStrictEqual(
      patched.web_accessible_resources[0].resources,
      ['overlay.js', 'engine-loader.js', 'engine.wasm'],
    );
    assert.strictEqual(manifest.name, 'SpeedReader');
  });

  it('does not list a replaced file twice', () => {
    const manifest = { name: 'SpeedReader', web_accessible_resources: [{ resources: ['focus-point.js'], matches: [] }] };
    const patched = patchManifest(manifest, 'blood', ['focus-point.js']);
    assert.deepStrictEqual(patched.web_accessible_resources[0].resources, ['focus-point.js']);
  });
});

describe('parseArguments', () => {
  it('accepts either app, and a window-only build of the Blood app', () => {
    assert.deepStrictEqual(parseArguments(['baseline']), { variant: 'baseline', windowOnly: false });
    assert.deepStrictEqual(parseArguments(['blood']), { variant: 'blood', windowOnly: false });
    assert.deepStrictEqual(parseArguments(['blood', '--window-only']), { variant: 'blood', windowOnly: true });
  });

  it('refuses anything else', () => {
    const refused = [[], ['swift'], ['baseline', '--window-only'], ['blood', '--fast'], ['blood', '--window-only', 'x']];
    for (const args of refused) assert.strictEqual(parseArguments(args), null, args.join(' '));
  });
});
