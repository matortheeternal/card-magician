import esbuild from 'esbuild';
import fs from 'node:fs/promises';
import path from 'path';
import { getSourceFiles, getPlatformAliases } from './buildHelpers.js';
import { shoelaceIcons } from './shoelaceIcons.js';
import { thirdPartyNoticesPlugin } from './thirdPartyNoticesPlugin.js';

function isApplicationCode(file) {
    return file.endsWith('.js')
        && !file.endsWith('.tests.js')
        && !file.endsWith('.smoke.js');
}

export async function getApplicationEntry() {
    return [
        './shared/reporting.js',
        './shared/prototypeExtensions.js',
        './shared/reporting/saveErrorsToDisk.js',
        './shared/log.js',
        './shared/localize.js',
        './ui/lattice.js',
        ...await getSourceFiles(file => {
            return file.startsWith('domain/')
                && isApplicationCode(file);
        }),
        ...await getSourceFiles(file => {
            return file.startsWith('ui/')
                && file !== 'ui/lattice.js'
                && isApplicationCode(file);
        }),
        './startup.js',
    ].map(filePath => `import '${filePath}';`).join('\n');
}

async function buildJs({ minify, sourcemap, target, outdir }) {
    await esbuild.build({
        stdin: {
            contents: await getApplicationEntry(),
            resolveDir: path.join(process.cwd(), 'src'),
            sourcefile: 'main.js'
        },
        alias: getPlatformAliases(target),
        plugins: [thirdPartyNoticesPlugin(target)],
        bundle: true,
        outfile: path.join(outdir, 'js/main.js'),
        keepNames: true,
        format: 'iife',
        sourcemap,
        sourcesContent: true,
        minify,
        target: ['es2020'],
        loader: {
            '.html': 'text',
            '.css': 'text'
        }
    });
}

async function copyIcons({ outdir }) {
    const sourceDir = 'node_modules/bootstrap-icons/icons';
    const targetDir = path.join(outdir, 'assets/icons');
    await fs.rm(path.join(outdir, 'shoelace'), { recursive: true, force: true });
    await fs.rm(targetDir, { recursive: true, force: true });
    await fs.mkdir(targetDir, { recursive: true });
    await Promise.all(shoelaceIcons.map(icon => {
        return fs.copyFile(
            path.join(sourceDir, `${icon}.svg`),
            path.join(targetDir, `${icon}.svg`)
        );
    }));
}

async function buildCss({ minify, outdir }) {
    const main = [
        '@lattice-elements/lattice/theme/lattice-light.css',
        '@lattice-elements/lattice/theme/lattice-dark.css',
        ...(await getSourceFiles(file => {
            return file.endsWith('.css') && file !== 'main.css';
        })).sort(),
        './main.css'
    ].map(filePath => `@import ${JSON.stringify(filePath)};`).join('\n');

    await esbuild.build({
        stdin: {
            contents: main,
            resolveDir: path.join(process.cwd(), 'src'),
            sourcefile: 'styles.css',
            loader: 'css'
        },
        bundle: true,
        outfile: path.join(outdir, 'css/main.css'),
        minify
    });
}

export async function buildApp({
    minify = false, sourcemap = minify ? false : 'inline', target = 'electron',
    outdir = 'resources'
} = {}) {
    console.log(`[build] building app (${target})`);
    await buildJs({ minify, sourcemap, target, outdir });
    await buildCss({ minify, outdir });
    await copyIcons({ outdir });
}
