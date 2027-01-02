import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const htmlPath = `${root}/www/index.html`;
let html = readFileSync(htmlPath, 'utf8');
const updateSlot = '<!-- AKHER_UPDATE_SLOT -->';
if (!html.includes(updateSlot)) {
  html = html.replace('<!-- Daily Reminders -->', `${updateSlot}\n      <!-- Daily Reminders -->`);
}
const scriptTags = '<script src="./assets/app-version.js"></script>\n  <script src="./assets/app-updater.js"></script>';
if (!html.includes('./assets/app-updater.js')) {
  html = html.replace('</body>', `${scriptTags}\n</body>`);
}
writeFileSync(htmlPath, html, 'utf8');

const versionName = process.env.APP_VERSION_NAME || '1.0.0';
const versionCode = Number(process.env.APP_VERSION_CODE || 1);
if (!Number.isSafeInteger(versionCode) || versionCode < 1) throw new Error('APP_VERSION_CODE must be a positive integer.');
mkdirSync(`${root}/www/assets`, { recursive: true });
writeFileSync(`${root}/www/assets/app-version.js`,
  `window.AKHER_APP_VERSION = Object.freeze({name: ${JSON.stringify(versionName)}, code: ${versionCode}});\n`, 'utf8');

execFileSync('npx', ['esbuild', 'scripts/app-updater.mjs', '--bundle', '--format=iife', '--platform=browser', '--target=es2020', '--outfile=www/assets/app-updater.js'], { stdio: 'inherit' });
console.log(`Android update client prepared for ${versionName} (versionCode ${versionCode}).`);
