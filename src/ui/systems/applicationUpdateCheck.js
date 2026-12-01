import platform from '../../shared/platformAdapter.js';
import { showUpdateNotice } from './updateNotices.js';
import '../components/ApplicationUpdateNotice.js';
import { updatePreferences } from '../../domain/extensions/updatePreferences.js';

const L = localize('application-update-notice');

async function downloadUpdate(notice) {
    if (notice.downloading) return;
    notice.downloading = true;
    notice.render();
    try {
        await platform.downloadApplicationUpdate();
        notice.downloaded = true;
    } catch (error) {
        log('startup').warn('Could not download the application update', error);
        void dialog.alert(L`Unable to download the Card Magician update. Try again.`);
    } finally {
        notice.downloading = false;
        notice.render();
    }
}

async function restartForUpdate() {
    try {
        await platform.restartForApplicationUpdate();
    } catch (error) {
        log('startup').warn('Could not restart for the application update', error);
        void dialog.alert(L`Unable to restart Card Magician for the update. Try again.`);
    }
}

export async function checkForApplicationUpdate() {
    try {
        await updatePreferences.ready();
        if (!updatePreferences.checkApplicationAtStartup) return;
        const update = await platform.checkApplicationUpdate();
        if (!update) return;
        const notice = document.createElement('cm-application-update-notice');
        Object.assign(notice, update);
        notice.addEventListener('application-update-install', () => {
            void downloadUpdate(notice);
        });
        notice.addEventListener('application-update-restart', () => {
            void restartForUpdate();
        });
        showUpdateNotice(notice);
    } catch (error) {
        log('startup').warn('Could not check for application updates', error);
    }
}
