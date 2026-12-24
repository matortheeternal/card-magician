export const mainProcessBundles = [{
    entryPoints: ['electron/autoUpdates.js'],
    outfile: 'electron/autoUpdates.js',
    bundle: true,
    platform: 'node',
    format: 'esm',
    external: ['electron'],
    banner: {
        js: 'import { createRequire } from \'node:module\';\n'
            + 'const require = createRequire(import.meta.url);'
    }
}, {
    entryPoints: ['electron/ExtensionRegistry.js'],
    outfile: 'electron/ExtensionRegistry.js',
    bundle: true,
    platform: 'node',
    format: 'esm'
}];
