import { collectThirdPartyNotices } from '../licenses/thirdPartyNotices.js';
import { compressNotices } from '../licenses/compressNotices.js';
import {
    platformPackageDirs, rendererPackageDirs
} from '../licenses/platformPackages.js';

const NAMESPACE = 'third-party-notices';
const MODULE_ID = /^@third-party-notices$/;
const ANY_PATH = /.*/;

function resolveNotices(build) {
    build.onResolve({ filter: MODULE_ID }, args => ({
        path: args.path, namespace: NAMESPACE
    }));
}

function emptyNotices() {
    return {
        name: `${NAMESPACE}-empty`,
        setup(build) {
            resolveNotices(build);
            build.onLoad({ filter: ANY_PATH, namespace: NAMESPACE }, () => ({
                contents: JSON.stringify(compressNotices([])), loader: 'json'
            }));
        }
    };
}

async function collectNotices(initialOptions, target) {
    const rootDir = process.cwd();
    const rendererOptions = { ...initialOptions, plugins: [emptyNotices()] };
    const packageDirs = [
        ...await rendererPackageDirs(rendererOptions, rootDir),
        ...await platformPackageDirs(target, rootDir)
    ];
    return collectThirdPartyNotices(rootDir, packageDirs);
}

export function thirdPartyNoticesPlugin(target) {
    return {
        name: NAMESPACE,
        setup(build) {
            resolveNotices(build);
            build.onLoad({ filter: ANY_PATH, namespace: NAMESPACE }, async () => {
                const notices = await collectNotices(build.initialOptions, target);
                const contents = JSON.stringify(compressNotices(notices));
                return { contents, loader: 'json' };
            });
        }
    };
}

export const emptyNoticesPlugin = emptyNotices();
