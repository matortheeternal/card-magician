import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from './dev/buildApp.js';
import { buildMagic } from '@card-magician/magic/esbuild.config.js';

const SHELL_DIR = 'src/platforms/web/shell';
const BUILD_ID_PLACEHOLDER = '__CARD_MAGICIAN_BUILD__';

const shellFiles = {
    'index.html': `${SHELL_DIR}/index.html`,
    'manifest.webmanifest': `${SHELL_DIR}/manifest.webmanifest`,
    'js/shell.js': `${SHELL_DIR}/shell.js`,
    'favicon.ico': 'resources/favicon.ico',
    'icons/icon-192.png': 'resources/icons/appIcon.png',
    'icons/icon-512.png': 'build/icons/icon.png'
};

async function copyShellFiles(outdir) {
    await fs.cp('resources/icons', path.join(outdir, 'icons'), { recursive: true });
    for (const [target, source] of Object.entries(shellFiles)) {
        const destination = path.join(outdir, target);
        await fs.mkdir(path.dirname(destination), { recursive: true });
        await fs.copyFile(source, destination);
    }
}

async function writeServiceWorker(outdir) {
    const { version } = JSON.parse(await fs.readFile('package.json', 'utf8'));
    const source = await fs.readFile(`${SHELL_DIR}/serviceWorker.js`, 'utf8');
    const buildId = `${version}-${Date.now().toString(36)}`;
    await fs.writeFile(
        path.join(outdir, 'serviceWorker.js'),
        source.replace(BUILD_ID_PLACEHOLDER, buildId)
    );
}

export async function buildWeb({ minify = true, outdir = 'dist/web' } = {}) {
    await fs.rm(outdir, { recursive: true, force: true });
    await buildApp({ minify, target: 'web', outdir });
    await buildMagic({ minify });
    await copyShellFiles(outdir);
    await writeServiceWorker(outdir);
    console.log(`[build] web build written to ${outdir}`);
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
    const minify = !process.argv.includes('--dev');
    buildWeb({ minify }).catch(error => {
        console.error(error);
        process.exit(1);
    });
}
