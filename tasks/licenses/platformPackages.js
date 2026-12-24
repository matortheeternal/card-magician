import esbuild from 'esbuild';
import path from 'node:path';
import { bundledPackageDirs } from './bundledPackages.js';
import { mainProcessBundles } from '../release/mainProcessBundles.js';

async function analyze(options) {
    const result = await esbuild.build({ ...options, write: false, metafile: true });
    return result.metafile;
}

async function mainProcessPackageDirs(rootDir) {
    const metafiles = await Promise.all(mainProcessBundles.map(analyze));
    return metafiles.flatMap(metafile => bundledPackageDirs(metafile, rootDir));
}

const platformPackages = {
    electron: async rootDir => [
        path.join(rootDir, 'node_modules', 'electron'),
        ...await mainProcessPackageDirs(rootDir)
    ],
    web: async () => []
};

export async function rendererPackageDirs(options, rootDir) {
    return bundledPackageDirs(await analyze(options), rootDir);
}

export function platformPackageDirs(target, rootDir) {
    return platformPackages[target](rootDir);
}
