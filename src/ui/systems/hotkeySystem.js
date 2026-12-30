import { getActiveModal } from '../modals/modalManager.js';
import { findHotkey } from './hotkeyBindings.js';

const modifiers = [
    ['Ctrl', 'ctrlKey'], ['Shift', 'shiftKey'], ['Alt', 'altKey'], ['Meta', 'metaKey']
];
const ignoredKeys = [
    'Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'Dead', 'Unidentified'
];
let recorder;
let recordedKey;
const navigationHotkeys = ['arrowup', 'arrowdown'];
const editingHotkeys = [
    'ctrl+c', 'ctrl+v', 'ctrl+x', 'ctrl+a', 'delete', ...navigationHotkeys
];
const navigationControlSelector = [
    'input', 'textarea', 'select', 'button',
    'ltc-input', 'ltc-textarea', 'ltc-select', 'ltc-range', 'ltc-radio-group',
    'ltc-button', 'ltc-menu', 'ltc-tabs', 'ltc-tree',
    '[role="combobox"]', '[role="listbox"]', '[role="spinbutton"]',
    '[role="slider"]', '[role="menu"]', '[role="tree"]', '[role="tablist"]'
].join(', ');

function activeModifiers(event) {
    return modifiers.filter(([, property]) => event[property]).map(([name]) => name);
}

function shortcutFromEvent(event, keys = activeModifiers(event)) {
    const key = event.key;
    const name = key === ' ' ? 'Space' : formatKey(key);
    return [...keys, name].join('+');
}

function formatKey(key) {
    const upper = key.toUpperCase();
    return key.length === 1 && upper.length === 1 ? upper : key;
}

export function recordHotkey(target, callback, preview) {
    const capture = { target, callback, preview };
    recorder = capture;
    return () => {
        if (recorder === capture) recorder = undefined;
    };
}

function consume(event) {
    event.stopImmediatePropagation();
    event.preventDefault();
}

function isComposing(event) {
    return event.isComposing || event.getModifierState('AltGraph');
}

function physicalKey(event) {
    return event.code || event.key;
}

function recordKeyDown(event) {
    const keys = activeModifiers(event);
    if (event.key === 'Tab' && !keys.length) return;
    consume(event);
    if (event.repeat || isComposing(event)) return;
    recorder.preview(keys.join('+'));
    if (ignoredKeys.includes(event.key)) return;
    if (keys.length) {
        recordedKey = physicalKey(event);
        recorder.callback(shortcutFromEvent(event, keys));
        return;
    }
    if (event.key === 'Escape') recorder.callback(null);
}

function isRecordedRepeat(event) {
    if (!event.repeat) recordedKey = undefined;
    return recordedKey === physicalKey(event);
}

function userHasTextSelected() {
    const sel = window.getSelection();
    return sel?.type === 'Range'
        && sel.toString().trim().length > 0;
}

function isUserEditing() {
    const el = document.activeElement;
    if (!el) return false;

    return el.tagName === 'INPUT'
        || el.tagName === 'TEXTAREA'
        || el.isContentEditable
        || userHasTextSelected();
}

function navigationBelongsToControl(event, shortcut) {
    if (!navigationHotkeys.includes(shortcut)) return false;
    return event.composedPath().some(element =>
        element instanceof Element
        && (element.matches(navigationControlSelector) || element.isContentEditable));
}

function targetCapturesShortcut(event) {
    return event.composedPath().some(element =>
        element?.capturesShortcut?.(event));
}

function isHotkeyBlocked(event) {
    return isComposing(event)
        || dialog.isOpen
        || Boolean(getActiveModal()?.capturesHotkeys)
        || targetCapturesShortcut(event);
}

function dispatchHotkey(event) {
    if (isHotkeyBlocked(event)) return;
    const shortcut = shortcutFromEvent(event).toLowerCase();
    const hotkey = findHotkey(shortcut);
    if (!hotkey) return;
    if (navigationBelongsToControl(event, shortcut)) return;
    if (isUserEditing() && editingHotkeys.includes(shortcut)) {
        log('user').debug(`User editing, ignoring hotkey ${shortcut}`);
        return;
    }
    consume(event);
    log('user').info(`User pressed hotkey ${shortcut}`);
    hotkey.action?.(event);
}

function onKeyDown(event) {
    if (recorder && event.composedPath().includes(recorder.target))
        return recordKeyDown(event);
    if (isRecordedRepeat(event)) return consume(event);
    dispatchHotkey(event);
}

function onKeyUp(event) {
    if (recordedKey === physicalKey(event)) recordedKey = undefined;
    if (recorder) recorder.preview(activeModifiers(event).join('+'));
}

export function startHotkeyDispatch() {
    document.addEventListener('keydown', onKeyDown, { capture: true });
    document.addEventListener('keyup', onKeyUp, { capture: true });
}
