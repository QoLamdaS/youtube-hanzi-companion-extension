import { build } from 'esbuild';
import { cp, mkdir, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });

const common = { bundle: true, charset: 'utf8', target: 'chrome102', legalComments: 'eof' };
// Content scripts cannot be ES modules, so they are bundled as a single IIFE.
await build({ ...common, format: 'iife', entryPoints: ['src/content/content.js'], outfile: 'dist/content/content.js' });
for (const file of ['background/service-worker', 'popup/popup', 'options/options']) {
  await build({ ...common, format: 'esm', entryPoints: [`src/${file}.js`], outfile: `dist/${file}.js` });
}
for (const file of ['popup/popup.html', 'popup/popup.css', 'options/options.html', 'options/options.css',
  'styles/captions.css', 'styles/ui.css']) {
  await cp(`src/${file}`, `dist/${file}`);
}
await cp('public/icons', 'dist/icons', { recursive: true });
for (const file of ['manifest.json', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'PRIVACY.md']) {
  await cp(file, `dist/${file}`);
}
console.log('Built dist/');
