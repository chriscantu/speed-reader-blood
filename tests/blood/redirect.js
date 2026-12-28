// Bun preload: makes the original engine paths load the Blood wrappers, so the original tests
// run against Blood without being edited.
import { plugin } from 'bun';
import { fileURLToPath } from 'node:url';
import { REDIRECTED_MODULES } from './ported-modules.js';

const originalPaths = new RegExp(`Resources/rsvp/(${REDIRECTED_MODULES.join('|')})\\.js$`);

plugin({
  name: 'blood-engine-redirect',
  setup(build) {
    build.onLoad({ filter: originalPaths }, ({ path }) => {
      const [, name] = path.match(originalPaths);
      const wrapper = fileURLToPath(new URL(`../../blood/web/${name}.js`, import.meta.url));
      return { contents: `export * from ${JSON.stringify(wrapper)};`, loader: 'js' };
    });
  },
});
