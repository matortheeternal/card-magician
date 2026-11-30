import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import {
    assignHotkey, clearHotkeys, hotkeyBindings, removeHotkey, resetHotkeys
} from '../systems/hotkeyBindings.js';
import { recordHotkey } from '../systems/hotkeySystem.js';
import { renderHotkeyGroups } from './hotkeyGroups.js';
import { keycaps, shortcutControls, shortcutMenuItems } from './shortcutControls.js';

const L = localize('hotkey-settings');
const report = createReporter({ unit: 'HotkeySettings' });

export default class HotkeySettings extends CardMagicianSettings {
    static id = 'cm-hotkey-settings';
    static parentId = 'cm-application-settings';
    static label = L`Hotkeys`;

    static search(query) {
        return [...hotkeyBindings.values()]
            .map(binding => ({ id: binding.id, label: binding.label() }))
            .filter(field => this.fieldMatches(field, query));
    }

    disconnectedCallback() {
        this.stopRecording();
        clearTimeout(this.flashTimer);
        super.disconnectedCallback();
    }

    get status() {
        return this.querySelector('output');
    }

    get pressedKeys() {
        return this.querySelector('.pressed-keys');
    }

    showKeys(shortcut) {
        this.pressedKeys.replaceChildren(...(shortcut ? keycaps(shortcut) : []));
    }

    render() {
        this.innerHTML = `
            <header><h1>${HotkeySettings.label}</h1></header>
            <div class="hotkey-flash">
                <output role="status"></output>
                <div class="pressed-keys" aria-hidden="true"></div>
            </div>
            ${renderHotkeyGroups()}
        `;
        this.renderShortcuts();
    }

    get actionRows() {
        return this.querySelectorAll('tr[data-binding-id]');
    }

    renderShortcuts() {
        for (const row of this.actionRows) {
            const binding = hotkeyBindings.get(row.dataset.bindingId);
            const list = row.querySelector('.shortcut-list');
            list.replaceChildren(...shortcutControls(binding));
            row.querySelector('sl-menu').replaceChildren(...shortcutMenuItems(binding));
        }
    }

    bind() {
        this.watch('hotkeys', hotkeyBindings, '', () => this.renderShortcuts());
        this.handleEvents('click', {
            edit: event => this.startRecording(event.target.closest('button')),
        });
        this.on('sl-select', event => this.selectAction(event.detail.item));
        this.on('focusout', event => {
            if (event.target === this.recordingButton) this.stopRecording();
        });
    }

    flash(message, duration) {
        clearTimeout(this.flashTimer);
        this.status.textContent = message;
        this.showKeys('');
        if (duration) this.flashTimer = setTimeout(() => this.flash(''), duration);
    }

    startRecording(button) {
        this.stopRecording();
        const { bindingId } = button.closest('tr').dataset;
        const previous = button.dataset.shortcut;
        button.focus();
        this.recordingButton = button;
        button.setAttribute('aria-pressed', 'true');
        this.flash(L`Press a modifier and a key, or Escape to cancel.`);
        this.cancelCapture = recordHotkey(button, shortcut => {
            this.stopRecording();
            if (!shortcut) return;
            this.actionTrigger(bindingId).focus();
            this.flash(L`Shortcut recorded`, 900);
            this.showKeys(shortcut);
            void this.saveShortcut(bindingId, shortcut, previous);
        }, shortcut => this.showKeys(shortcut));
    }

    stopRecording() {
        if (!this.cancelCapture) return;
        this.cancelCapture();
        this.cancelCapture = undefined;
        this.recordingButton.removeAttribute('aria-pressed');
        this.recordingButton = undefined;
        this.flash('');
    }

    actionTrigger(id) {
        return this.querySelector(`#actions-${id}`);
    }

    selectAction(item) {
        const { bindingId } = item.closest('tr').dataset;
        const trigger = this.actionTrigger(bindingId);
        trigger.focus();
        const actions = {
            add: () => this.startRecording(trigger),
            remove: () => removeHotkey(bindingId, item.dataset.shortcut),
            clear: () => clearHotkeys(bindingId),
            reset: () => this.restoreDefaults(bindingId),
        };
        const pending = actions[item.value]();
        pending?.catch(error => this.reportSaveError(error));
    }

    restoreDefaults(id) {
        const { defaultShortcut } = hotkeyBindings.get(id);
        return this.saveAssignment(resetHotkeys(id), defaultShortcut);
    }

    saveShortcut(id, shortcut, previous) {
        return this.saveAssignment(assignHotkey(id, shortcut, previous), shortcut)
            .catch(error => this.reportSaveError(error));
    }

    async saveAssignment(pending, shortcut) {
        const displaced = await pending;
        if (displaced && !this.recordingButton)
            this.flash(L`Moved ${shortcut} from ${displaced.label()}.`, 3500);
    }

    reportSaveError(error) {
        if (!this.recordingButton) this.flash(L`Could not save hotkeys.`, 5000);
        report('save', error);
    }
}

registerSettings(HotkeySettings);
