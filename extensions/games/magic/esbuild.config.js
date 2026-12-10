import esbuild from 'esbuild';
import fs from 'node:fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcDir = path.resolve(__dirname, 'src');

async function getCssFiles() {
    const files = await fs.readdir(srcDir, { recursive: true });
    return files
        .map(file => file.replaceAll('\\', '/'))
        .filter(file => file.endsWith('.css'))
        .sort()
        .map(file => `./${file}`);
}

async function buildJs({ minify }) {
    await esbuild.build({
        entryPoints: [path.resolve(srcDir, 'main.js')],
        bundle: true,
        outdir: __dirname,
        format: 'esm',
        sourcemap: !minify,
        keepNames: true,
        minify,
        target: ['es2020'],
        loader: {
            '.html': 'text',
        },
    });
}

async function buildCss({ minify }) {
    const cssFiles = await getCssFiles();
    const contents = cssFiles
        .map(filePath => `@import ${JSON.stringify(filePath)};`)
        .join('\n');

    await esbuild.build({
        stdin: {
            contents,
            resolveDir: srcDir,
            sourcefile: 'styles.css',
            loader: 'css',
        },
        bundle: true,
        outfile: path.resolve(__dirname, 'main.css'),
        sourcemap: !minify,
        minify,
    });
}

export async function buildMagic({ minify = false }) {
    console.log('[build] building magic module');
    await buildJs({ minify });
    await buildCss({ minify });
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
    const args = process.argv.slice(2);
    const minify = false;
    buildMagic({ minify }).catch(err => {
        console.error(err);
        process.exit(1);
    });
}
