import platform from '../../shared/platformAdapter.js';
import { registerPendingSave } from '../../lifecycle.js';

const STORAGE_KEY = 'hotkeys';
const report = createReporter({ unit: 'Hotkeys' });
const save = (() => platform.storeData(STORAGE_KEY, overrides)).debounce(0);

export const hotkeyBindings = new Map();
let overrides = {};

export function registerHotkey(id, label, defaultShortcut, action) {
    if (hotkeyBindings.has(id)) throw new Error(`Hotkey ${id} already registered.`);
    const binding = {
        id, label, defaultShortcut, action,
        get shortcut() {
            if (Object.hasOwn(overrides, id)) return overrides[id];
            return defaultShortcut;
        },
        remove() {
            if (hotkeyBindings.get(id) === binding) hotkeyBindings.delete(id);
        }
    };
    hotkeyBindings.set(id, binding);
    return binding;
}

export async function initializeHotkeyBindings() {
    const stored = await platform.getStoredData(STORAGE_KEY)
        .catch(error => report('load', error));
    if (stored && typeof stored === 'object') {
        overrides = Object.fromEntries(Object.entries(stored).filter(([, shortcut]) =>
            shortcut === null || typeof shortcut === 'string' && shortcut.length > 0));
    }
    registerPendingSave(save);
}

export function findHotkey(shortcut) {
    const normalized = shortcut.toLowerCase();
    return [...hotkeyBindings.values()].find(binding =>
        binding.shortcut?.toLowerCase() === normalized);
}

export async function assignHotkey(id, shortcut) {
    const duplicate = findHotkey(shortcut);
    if (duplicate?.id === id) return;
    overrides = { ...overrides, [id]: shortcut };
    if (duplicate) overrides[duplicate.id] = null;
    changed(hotkeyBindings);
    await save();
    return duplicate;
}
