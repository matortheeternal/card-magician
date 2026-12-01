import { showUpdateNotice } from './updateNotices.js';
import { executeAction } from './actionSystem.js';
import { updatePreferences } from '../../domain/extensions/updatePreferences.js';
import {
    availableUpdates, updateKey
} from '../../domain/extensions/updateAvailability.js';
import '../components/extensionUpdateNotice/ExtensionUpdateNotice.js';

const disabledArgument = '--no-extension-update-check';

function isDisabled() {
    return appEnvironment.args.includes(disabledArgument)
        || !updatePreferences.checkAtStartup;
}

function hasUnseenUpdates(rows) {
    return rows.some(row => !updatePreferences.isDismissed(updateKey(row)));
}

function showNotice(rows) {
    const notice = document.createElement('cm-extension-update-notice');
    notice.count = rows.length;
    notice.addEventListener('extension-updates-review-requested', () => {
        void executeAction('review-extension-updates');
    });
    notice.addEventListener('extension-update-notice-dismissed', () => {
        void updatePreferences.dismiss(rows.map(updateKey));
    });
    showUpdateNotice(notice);
}

export async function checkForExtensionUpdates() {
    try {
        await updatePreferences.ready();
        if (isDisabled()) return;
        const rows = await availableUpdates();
        if (hasUnseenUpdates(rows)) showNotice(rows);
    } catch (error) {
        log('startup').warn('Could not check for extension updates', error);
    }
}
