import platform from '../../shared/platformAdapter.js';
import { registerPendingSave } from '../../lifecycle.js';

const STORAGE_KEY = 'cardListColumns';
const report = createReporter({ unit: 'CardListColumns' });

export const columnLayouts = {};

const save = (() => platform.storeData(STORAGE_KEY, columnLayouts)).debounce(0);

function isLayoutEntry(entry) {
    return typeof entry?.id === 'string' && typeof entry.visible === 'boolean';
}

function toLayoutEntry({ id, visible }) {
    return { id, visible };
}

function loadLayouts(stored) {
    for (const [gameId, layout] of Object.entries(stored ?? {})) {
        if (!Array.isArray(layout)) continue;
        columnLayouts[gameId] = layout.filter(isLayoutEntry).map(toLayoutEntry);
    }
}

export async function initializeColumnPreferences() {
    const stored = await platform.getStoredData(STORAGE_KEY)
        .catch(error => report('load', error));
    loadLayouts(stored);
    registerPendingSave(save);
}

export function getColumnLayout(gameId) {
    return columnLayouts[gameId] ?? [];
}

export async function updateColumnLayout(gameId, layout) {
    columnLayouts[gameId] = layout.map(toLayoutEntry);
    changed(columnLayouts, gameId);
    await save();
}

export async function resetColumnLayout(gameId) {
    delete columnLayouts[gameId];
    changed(columnLayouts, gameId);
    await save();
}
