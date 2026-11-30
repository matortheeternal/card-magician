import platform from '../../shared/platformAdapter.js';
import { registerPendingSave } from '../../lifecycle.js';

const STORAGE_KEY = 'hotkeys';
const report = createReporter({ unit: 'Hotkeys' });
const save = (() => platform.storeData(STORAGE_KEY, overrides)).debounce(0);

export const hotkeyBindings = new Map();
let overrides = {};

export function registerHotkey(group, id, label, defaultShortcut, action) {
    if (hotkeyBindings.has(id)) throw new Error(`Hotkey ${id} already registered.`);
    const binding = {
        group, id, label, defaultShortcut, action,
        get shortcuts() {
            if (Object.hasOwn(overrides, id)) return overrides[id];
            return [defaultShortcut];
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
        overrides = Object.fromEntries(Object.entries(stored)
            .map(([id, value]) => [id, readShortcuts(value)])
            .filter(([, shortcuts]) => shortcuts !== undefined));
    }
    registerPendingSave(save);
}

function readShortcuts(value) {
    if (value === null) return [];
    if (typeof value === 'string' && value.length) return [value];
    if (Array.isArray(value)) return value.filter(key => typeof key === 'string' && key);
}

function sameShortcut(left, right) {
    return left.toLowerCase() === right.toLowerCase();
}

export function findHotkey(shortcut) {
    return [...hotkeyBindings.values()].find(binding =>
        binding.shortcuts.some(key => sameShortcut(key, shortcut)));
}

function withoutShortcut(binding, shortcut) {
    return binding.shortcuts.filter(key => !sameShortcut(key, shortcut));
}

function withShortcut(binding, shortcut, previous, owner) {
    if (owner === binding) return withoutShortcut(binding, previous);
    if (previous) return binding.shortcuts.map(key => key === previous ? shortcut : key);
    return [...binding.shortcuts, shortcut];
}

export async function assignHotkey(id, shortcut, previous) {
    const binding = hotkeyBindings.get(id);
    if (previous && sameShortcut(previous, shortcut)) return;
    const owner = findHotkey(shortcut);
    if (owner === binding && !previous) return;
    const shortcuts = withShortcut(binding, shortcut, previous, owner);
    return saveAssignment(binding, shortcuts, shortcut, owner);
}

async function saveAssignment(binding, shortcuts, shortcut, owner) {
    const next = { ...overrides };
    delete next[binding.id];
    if (shortcuts) next[binding.id] = shortcuts;
    const displaced = owner === binding ? undefined : owner;
    if (displaced) next[displaced.id] = withoutShortcut(displaced, shortcut);
    await saveOverrides(next);
    return displaced;
}

export function resetHotkeys(id) {
    const binding = hotkeyBindings.get(id);
    const shortcut = binding.defaultShortcut;
    return saveAssignment(binding, undefined, shortcut, findHotkey(shortcut));
}

export function clearHotkeys(id) {
    return saveOverrides({ ...overrides, [id]: [] });
}

export function removeHotkey(id, shortcut) {
    const binding = hotkeyBindings.get(id);
    return saveOverrides({ ...overrides, [id]: withoutShortcut(binding, shortcut) });
}

function saveOverrides(next) {
    overrides = next;
    changed(hotkeyBindings);
    return save();
}
