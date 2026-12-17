// Builds static release files into dist/. Output is plain IIFE scripts (no ES modules)
// so that it also works when opened from file:// inside OBS.
import * as esbuild from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const serve = process.argv.includes('--serve');

const options = {
    entryPoints: { config: 'src/config/main.js', view: 'src/view/main.js' },
    outdir: 'dist',
    bundle: true,
    format: 'iife',
    target: ['chrome110'],
    minify: !serve,
    sourcemap: serve,
    loader: { '.woff': 'dataurl', '.woff2': 'dataurl' },
    logLevel: 'info',
};

function copyHtml() {
    mkdirSync('dist', { recursive: true });
    for (const f of ['config.html', 'view.html']) {
        cpSync(`src/${f}`, `dist/${f}`);
    }
}

if (serve) {
    copyHtml();
    const ctx = await esbuild.context(options);
    await ctx.watch();
    const { port } = await ctx.serve({ servedir: 'dist', port: 8080 });
    console.log(`Serving on http://localhost:${port}/config.html and /view.html`);
    console.log('(html files are copied once at start; restart after editing them)');
} else {
    rmSync('dist', { recursive: true, force: true });
    await esbuild.build(options);
    copyHtml();
}
