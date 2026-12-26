import { registerPendingSave } from '../../../lifecycle.js';
import Modal from '../Modal.js';
import { registerModal } from '../modalManager.js';
import { initializeFields } from '../../systems/fieldSystem.js';
import { flushPendingCardEdits } from '../../systems/cardEditingSystem.js';
import {
    getScripts, renameScript, runScript, saveScript
} from '../../../domain/scripts/scriptManager.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import targetCards, { scopeField } from '../cardScope.js';

const L = localize('automate-modal');

export default class AutomateModal extends Modal {
    static id = 'cm-automate-modal';
    title = L`Automate`;
    capturesHotkeys = true;
    busy = false;
    fields = [
        scopeField(),
        { id: 'scriptId', label: L`Script`, type: 'select', compact: true, options: [] }
    ];

    constructor() {
        super();
        this.saveDraft = this.saveDraft.debounce(500);
    }

    connectedCallback() {
        this.project = window.activeProject;
        this.game = window.activeGame;
        this.updateScripts();
        initializeFields(this.fields, this.model);
        this.loadScript();
        super.connectedCallback();
        const modal = this;
        this.unregisterScriptSave = registerPendingSave({
            get pending() { return modal.model.script.dirty || modal.saveDraft.pending; },
            flush: () => modal.flushScript()
        });
        this.updateControls();
    }

    disconnectedCallback() {
        this.unregisterScriptSave?.();
        super.disconnectedCallback();
    }

    get scriptField() { return this.fields.find(field => field.id === 'scriptId'); }
    get controls() { return this.querySelector('.script-controls'); }
    get sourceField() { return this.querySelector('[field-id="source"]'); }
    get renameButton() {
        return this.querySelector('[data-click-action="renameScript"]');
    }
    get runButton() { return this.querySelector('[data-click-action="runScript"]'); }

    updateScripts() {
        this.scripts = getScripts();
        this.scriptField.options = this.scripts.map(script => ({
            id: encodeURIComponent(script.id), name: escapeHTML(script.name)
        }));
        changed(this.scriptField, 'options');
    }

    loadScript() {
        const script = this.scripts.find(script =>
            encodeURIComponent(script.id) === this.model.scriptId);
        this.model.script = {
            ...script,
            source: script?.source ?? '',
            fields: [{ id: 'source', label: L`JavaScript`, type: 'code', syntax: 'js' }]
        };
        changed(this.model, 'script');
    }

    renderBody() {
        return `
            <p class="script-warning">
                <strong>${L`This is an advanced feature. Use at your own risk.`}</strong>
            </p>
            <div class="script-controls">
                <div class="script-toolbar">
                    <form-field field-id="scriptId"></form-field>
                    <ltc-button size="small" variant="outline" color="success"
                        data-click-action="newScript">${L`New script`}</ltc-button>
                    <ltc-button size="small" variant="outline"
                        data-click-action="renameScript">
                        ${L`Rename`}
                    </ltc-button>
                </div>
                <form-field field-id="scope"></form-field>
                <form-field model-key="script" field-id="source"></form-field>
            </div>
        `;
    }

    renderActions() {
        return `
            <ltc-button data-click-action="close">${L`Close`}</ltc-button>
            <ltc-button color="warning" data-click-action="runScript">
                ${L`Run script`}
            </ltc-button>
        `;
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            newScript: () => this.run(() => this.newScript()),
            renameScript: () => this.run(() => this.renameScript()),
            runScript: () => this.run(() => this.runScript())
        };
    }

    bind() {
        super.bind();
        this.on('cm-field-changed', ({ detail }) => this.onFieldChanged(detail));
    }

    onFieldChanged({ fieldId, newValue }) {
        if (fieldId === 'source') this.queueScriptSave();
        if (fieldId === 'scriptId') this.switchScript(newValue);
    }

    switchScript(value) {
        this.model.scriptId = encodeURIComponent(this.model.script.id);
        changed(this.model, 'scriptId');
        return this.run(() => this.selectScript(decodeURIComponent(value)));
    }

    queueScriptSave() {
        const script = this.model.script;
        script.dirty = true;
        this.saveDraft(script).catch(error => {
            if (!this.busy && this.isConnected)
                return dialog.alert(error.message, { title: this.title });
        });
    }

    async saveDraft(script) {
        const { id, name, source } = script;
        await saveScript({ id, name, source });
        if (script.source === source) script.dirty = false;
    }

    async flushScript() {
        if (this.model.script.dirty && !this.saveDraft.pending)
            this.saveDraft(this.model.script).catch(() => {});
        if (this.saveDraft.pending) await this.saveDraft.flush();
    }

    close() {
        return this.run(() => super.close());
    }

    updateControls() {
        const unselected = !this.model.script.id;
        this.controls.inert = this.busy;
        this.renameButton.disabled = this.busy || unselected;
        this.runButton.disabled = this.busy || unselected;
        this.sourceField.hidden = unselected;
    }

    async run(action) {
        if (this.busy) return;
        this.busy = true;
        this.updateControls();
        try {
            await this.flushScript();
            await action();
        } catch (error) {
            await dialog.alert(error.message, { title: L`Automate` });
        } finally {
            this.busy = false;
            this.updateControls();
        }
    }

    selectScript(id) {
        this.updateScripts();
        this.model.scriptId = encodeURIComponent(id);
        changed(this.model, 'scriptId');
        this.loadScript();
    }

    async newScript() {
        const name = await dialog.prompt(L`Script name`, { title: L`New script` });
        if (name === null) return;
        const id = await saveScript({ name, source: '' });
        this.selectScript(id);
    }

    async renameScript() {
        const { id, name: defaultValue } = this.model.script;
        if (!id) return;
        const name = await dialog.prompt(L`Script name`, {
            title: L`Rename script`, defaultValue
        });
        if (name === null) return;
        this.selectScript(await renameScript(id, name));
    }

    async runScript() {
        const { script, scope } = this.model;
        if (!script.source.trim()) throw new Error(L`Enter a script to run.`);
        await flushPendingCardEdits();
        if (window.activeProject !== this.project)
            throw new Error(L`The active project changed. Reopen Automate to continue.`);
        const cards = targetCards(this.project, scope);
        if (!cards.length) throw new Error(L`There are no cards in this scope.`);
        const { updated, created, error }
            = await runScript(script, this.project, cards, this.game);
        if (!error) return;
        const result = L`Saved ${updated} changed cards and ${created} new cards.`;
        throw new Error(L`Script failed. ${error.message} ${result}`);
    }
}

registerModal(AutomateModal);
