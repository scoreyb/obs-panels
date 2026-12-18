import base from '../playwright.config';

// the README screenshots reuse the browser-test setup (server, fake clock, fixtures) but write files instead of comparing them
export default { ...base, testDir: '.', testMatch: 'readme-screenshots.spec.ts' };
