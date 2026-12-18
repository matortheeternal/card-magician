import platform from '../../../shared/platformAdapter.js';
import { RENDER_WORKER_SETTINGS } from './renderWorkerCount.js';

const STORAGE_KEY = 'exportPreferences';
const report = createReporter({ unit: 'ExportPreferences' });

export const exportPreferenceDefaults = Object.freeze({ renderWorkers: 'auto' });

function normalize(stored) {
    const preferences = { ...exportPreferenceDefaults, ...stored };
    if (!RENDER_WORKER_SETTINGS.includes(preferences.renderWorkers))
        preferences.renderWorkers = exportPreferenceDefaults.renderWorkers;
    return preferences;
}

/**
 * @returns {Promise<{renderWorkers: string}>}
 */
export async function loadExportPreferences() {
    const stored = await platform.getStoredData(STORAGE_KEY).catch(error => {
        report('load', error);
    });
    return normalize(stored);
}

/**
 * @param {object} changes
 * @returns {Promise<{renderWorkers: string}>}
 */
export async function updateExportPreferences(changes) {
    const preferences = normalize({ ...await loadExportPreferences(), ...changes });
    await platform.storeData(STORAGE_KEY, preferences);
    return preferences;
}
