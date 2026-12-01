import { chmodSync, copyFileSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import updater from 'electron-updater';

export default class AppImageUpdater extends updater.AppImageUpdater {
    doInstall({ isForceRunAfter }) {
        const image = process.env.APPIMAGE;
        const prefix = path.join(path.dirname(image), '.card-magician-update-');
        const staging = mkdtempSync(prefix);
        try {
            const replacement = path.join(staging, path.basename(image));
            copyFileSync(this.installerPath, replacement);
            chmodSync(replacement, 0o755);
            renameSync(replacement, image);
        } finally {
            rmSync(staging, { recursive: true, force: true });
        }
        if (isForceRunAfter) app.relaunch({ execPath: image, args: [] });
        return true;
    }
}
