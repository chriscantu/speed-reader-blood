import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installWindow, parseArguments, renameIdentifiers, patchManifest } from '../../scripts/build-blood-app.ts';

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

describe('installWindow', () => {
  let root;
  let app;
  let program;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'blood-app-'));
    app = join(root, 'Test.app');
    program = join(app, 'Contents/MacOS/SpeedReader');
    mkdirSync(join(app, 'Contents/MacOS'), { recursive: true });
    writeFileSync(program, 'swift window');
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("replaces the app's main program", () => {
    writeFileSync(join(root, 'window'), 'blood window');
    installWindow(app, join(root, 'window'));
    assert.strictEqual(readFileSync(program, 'utf-8'), 'blood window');
  });

  it("says how to build the window when it's missing", () => {
    assert.throws(() => installWindow(app, join(root, 'window')), /Run "make build-blood-window" first/);
    assert.strictEqual(readFileSync(program, 'utf-8'), 'swift window');
  });
});
