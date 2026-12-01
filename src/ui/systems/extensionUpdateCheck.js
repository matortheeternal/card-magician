import { showUpdateNotice } from './updateNotices.js';
import { executeAction } from './actionSystem.js';
import { updatePreferences } from '../../domain/extensions/updatePreferences.js';
import {
    availableUpdates, getKnownUpdates, updateKey
} from '../../domain/extensions/updateAvailability.js';
import '../components/extensionUpdateNotice/ExtensionUpdateNotice.js';

const disabledArgument = '--no-extension-update-check';
let startupCheck;
let workspaceCheck;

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

async function loadExtensionUpdates() {
    try {
        await updatePreferences.ready();
        if (isDisabled()) return;
        await availableUpdates();
    } catch (error) {
        log('startup').warn('Could not check for extension updates', error);
    }
}

export function checkForExtensionUpdates() {
    startupCheck ??= loadExtensionUpdates();
    return startupCheck;
}

export function showWorkspaceExtensionUpdates() {
    workspaceCheck ??= checkForExtensionUpdates().then(() => {
        if (isDisabled()) return;
        const rows = getKnownUpdates();
        if (hasUnseenUpdates(rows)) showNotice(rows);
    });
    return workspaceCheck;
}
