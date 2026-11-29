import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import { assignHotkey, hotkeyBindings } from '../systems/hotkeyBindings.js';
import { recordHotkey } from '../systems/hotkeySystem.js';
import { escapeHTML } from '../../shared/htmlUtils.js';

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
        super.disconnectedCallback();
    }

    get table() {
        return this.querySelector('table');
    }

    get status() {
        return this.querySelector('output');
    }

    render() {
        this.innerHTML = `
            <header><h1>${HotkeySettings.label}</h1></header>
            <p>${L`Select a hotkey, then press a modifier and a key.`}</p>
            <p>${L`If another action uses that hotkey, its binding will be cleared.`}</p>
            <output role="status"></output>
            <table>
                <thead><tr>
                    <th scope="col">${L`Action`}</th>
                    <th scope="col">${L`Hotkey`}</th>
                </tr></thead>
                <tbody>${[...hotkeyBindings.values()].map(binding => `
                    <tr>
                        <th scope="row" id="label-${binding.id}">
                            ${escapeHTML(binding.label())}
                        </th>
                        <td><sl-button size="small" id="key-${binding.id}"
                                aria-labelledby="label-${binding.id} key-${binding.id}"
                                data-binding-id="${binding.id}"></sl-button></td>
                    </tr>
                `).join('')}</tbody>
            </table>
        `;
        this.renderShortcuts();
    }

    renderShortcuts() {
        for (const button of this.table.querySelectorAll('sl-button')) {
            const binding = hotkeyBindings.get(button.dataset.bindingId);
            button.textContent = binding?.shortcut ?? L`Unassigned`;
        }
    }

    bind() {
        this.watch('hotkeys', hotkeyBindings, '', () => this.renderShortcuts());
        this.on('click', event => {
            const button = event.target.closest('sl-button[data-binding-id]');
            if (button) this.startRecording(button);
        });
        this.on('focusout', event => {
            if (event.target === this.recordingButton) this.stopRecording();
        });
    }

    startRecording(button) {
        this.stopRecording();
        button.focus();
        this.recordingButton = button;
        this.status.textContent = L`Press a modifier and a key, or Escape to cancel.`;
        button.textContent = L`Press keys…`;
        this.cancelCapture = recordHotkey(button, shortcut => {
            this.stopRecording();
            if (shortcut) void this.saveShortcut(button.dataset.bindingId, shortcut);
        });
    }

    stopRecording() {
        if (!this.cancelCapture) return;
        this.cancelCapture();
        this.cancelCapture = undefined;
        this.recordingButton = undefined;
        this.status.textContent = '';
        this.renderShortcuts();
    }

    async saveShortcut(id, shortcut) {
        try {
            const displaced = await assignHotkey(id, shortcut);
            if (displaced && !this.recordingButton)
                this.status.textContent = L`Cleared the hotkey for ${displaced.label()}.`;
        } catch (error) {
            this.status.textContent = L`Could not save hotkeys.`;
            report('save', error);
        }
    }
}

registerSettings(HotkeySettings);
