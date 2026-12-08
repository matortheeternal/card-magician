import platform from '../../shared/platformAdapter.js';
import { registerPendingSave } from '../../lifecycle.js';
import { layoutDefaults, normalizeLayout } from './layoutOptions.js';

const STORAGE_KEY = 'workspaceLayout';
const SAVE_DELAY = 250;
const report = createReporter({ unit: 'WorkspaceLayout' });
const save = (() => platform.storeData(STORAGE_KEY, preferences)).debounce(SAVE_DELAY);

let preferences = layoutDefaults;

export function getLayout() {
    return preferences;
}

function applyCardZoom(cardZoom) {
    const { body } = document;
    body.dataset.cardPreviewSize = cardZoom ? 'custom' : 'auto';
    body.style.setProperty('--cm-card-zoom', String((cardZoom ?? 100) / 100));
}

function applyLayout() {
    document.body.dataset.paneLayout = preferences.paneLayout;
    applyCardZoom(preferences.cardZoom);
}

async function applyUiZoom() {
    await platform.setZoomFactor(Number(preferences.uiZoom) / 100)
        .catch(error => report('zoom', error));
}

export async function initializeLayout() {
    const stored = await platform.getStoredData(STORAGE_KEY)
        .catch(error => report('load', error));
    preferences = normalizeLayout(stored);
    registerPendingSave(save);
    applyLayout();
    await applyUiZoom();
}

export async function updateLayout(values) {
    const previousZoom = preferences.uiZoom;
    preferences = normalizeLayout({ ...preferences, ...values });
    applyLayout();
    if (previousZoom !== preferences.uiZoom) await applyUiZoom();
    await save();
}
