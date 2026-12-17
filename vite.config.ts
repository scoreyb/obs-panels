// Each page (config, editor, view, demo) builds to ONE self-contained html file in dist/: script, styles and fonts are
// inlined, so it works when opened from file:// (OBS docks and browser sources). vite-plugin-singlefile cannot bundle several
// entries at once, so build.mjs builds the pages one after the other, choosing the page with OBS_PAGE.
import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export const PAGES = ['config', 'editor', 'view', 'demo'];

export default defineConfig(({ command }) => {
    const page = process.env.OBS_PAGE;
    return {
        root: resolve(__dirname, 'src/pages'),
        plugins: [vue(), ...(command === 'build' ? [viteSingleFile()] : [])],
        css: { preprocessorOptions: { scss: { loadPaths: [resolve(__dirname, 'src/styles')], api: 'modern-compiler' } } },
        server: { port: 8080, host: '127.0.0.1' },
        build: {
            outDir: resolve(__dirname, 'dist'),
            emptyOutDir: false,
            target: 'chrome110',
            assetsInlineLimit: 100_000_000,
            rollupOptions: { input: Object.fromEntries((page ? [page] : PAGES).map((p) => [p, resolve(__dirname, `src/pages/${p}.html`)])) },
        },
    };
});
