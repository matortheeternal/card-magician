import platform from '../../../shared/platformAdapter.js';
import CourierSidecar from '../courier/CourierSidecar.js';

async function existingSidecarOf(path) {
    const sidecarPath = CourierSidecar.sidecarPathOf(path);
    return await platform.checkFileExists(sidecarPath) ? sidecarPath : null;
}

export async function moveArtFile(source, target) {
    const sidecarPath = await existingSidecarOf(source);
    await platform.moveFile(source, target);
    if (!sidecarPath) return;
    await platform.moveFile(sidecarPath, CourierSidecar.sidecarPathOf(target));
}

export async function trashArtFile(path) {
    const sidecarPath = await existingSidecarOf(path);
    await platform.trashItem(path);
    if (sidecarPath) await platform.trashItem(sidecarPath);
}
