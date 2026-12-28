import platform from '../../../shared/platformAdapter.js';
import { ART_IMAGE_EXTENSIONS } from '../ArtAsset.js';
import CourierSidecar from './CourierSidecar.js';

function isArtImageName(name) {
    const lower = name.toLowerCase();
    return ART_IMAGE_EXTENSIONS.some(extension => lower.endsWith(extension));
}

async function fileNames(folder) {
    if (!await platform.checkFolderExists(folder)) return new Set();
    const entries = await platform.readDirectory(folder);
    const files = entries.filter(entry => entry.type === 'FILE');
    return new Set(files.map(entry => entry.entry));
}

async function readDelivery(folder, sidecarName) {
    const sidecarPath = await platform.getJoinedPath(folder, sidecarName);
    const sidecar = CourierSidecar.parse(await platform.readFile(sidecarPath));
    if (!sidecar) return null;
    const imageName = CourierSidecar.imageNameOf(sidecarName);
    const imagePath = await platform.getJoinedPath(folder, imageName);
    return { sidecar, sidecarPath, imageName, imagePath };
}

function isCompletePair(sidecarName, names) {
    if (!CourierSidecar.isSidecarName(sidecarName)) return false;
    const imageName = CourierSidecar.imageNameOf(sidecarName);
    return names.has(imageName) && isArtImageName(imageName);
}

export async function listDeliveries(folder) {
    const names = await fileNames(folder);
    const deliveries = [];
    for (const name of names) {
        if (!isCompletePair(name, names)) continue;
        const delivery = await readDelivery(folder, name);
        if (delivery) deliveries.push(delivery);
    }
    return deliveries;
}
