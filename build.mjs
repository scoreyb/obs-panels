// Builds the static release files into dist/: one self-contained html per page (script, styles and fonts inlined),
// so that it also works when opened from file:// inside OBS.
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { build } from 'vite';

const PAGES = ['config', 'editor', 'view', 'demo'];

// empty dist/ but keep the directory itself (a static server may be running inside it)
mkdirSync('dist', { recursive: true });
for (const f of readdirSync('dist')) rmSync(`dist/${f}`, { recursive: true, force: true });

for (const page of PAGES) {
    process.env.OBS_PAGE = page;
    await build({ configFile: 'vite.config.ts', logLevel: 'warn' });
    console.log(`built dist/${page}.html`);
}
