// Bundles scripts and styles into ../src/media. Run: npm ci && npm run build
import { build } from 'esbuild';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';

const out = '../src/media';
rmSync(`${out}/js`, { recursive: true, force: true });
rmSync(`${out}/css`, { recursive: true, force: true });
const common = { minify: true, target: ['es2022', 'safari16'], legalComments: 'none' };
await build({ ...common, entryPoints: ['js/viewer.js'], outfile: `${out}/js/viewer.js`, bundle: true, format: 'esm' });
await build({ ...common, entryPoints: ['js/site.js', 'js/admin.js'], outdir: `${out}/js`, format: 'esm' });
await build({ ...common, entryPoints: ['css/viewer.css', 'css/site.css', 'css/admin.css'], outdir: `${out}/css`, bundle: true, loader: { '.svg': 'dataurl' } });

const names = ['three', ...['core', 'markers-plugin', 'video-plugin', 'equirectangular-video-adapter', 'autorotate-plugin', 'gyroscope-plugin'].map((n) => `@photo-sphere-viewer/${n}`)];
writeFileSync(`${out}/THIRD-PARTY.txt`, `Bundled in js/viewer.js and css/viewer.css:\n\n${names.map((n) => {
  const { version } = JSON.parse(readFileSync(`node_modules/${n}/package.json`));
  return `=== ${n} ${version} ===\n${readFileSync(`node_modules/${n}/LICENSE`, 'utf8').trim()}\n`;
}).join('\n')}`);
