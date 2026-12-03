import focusOtherSection from './focusOtherSection.js';
import presentInspections, {
    describeFindings
} from './cardInspectionPresentation.js';
import bindInspectionInteractions from './inspectionInteractions.js';
import './InspectionPopup.js';
import { registerPendingSave } from '../../../lifecycle.js';
import html from './cardForm.html.js';
import {
    needsAutoTemplateRefresh,
    onActiveCardChanged,
    refreshAutoTemplate,
    saveCard
} from '../../../domain/projects/projectManager.js';
import { pushState, registerState } from '../../systems/navigationSystem.js';
import { toggleDisplay } from '../../../shared/htmlUtils.js';
import { executeAction, registerAction } from '../../systems/actionSystem.js';
import { registerHotkey } from '../../systems/hotkeyBindings.js';
import { flushPendingCardSaves } from '../../systems/cardEditingSystem.js';
import * as historySystem from '../../systems/historySystem.js';
import { isAutoTemplateField } from '../../../domain/template/autoTemplate.js';

const L = localize('card-form');
const report = createReporter({
    unit: 'CardForm',
    label: 'Card Editor'
});
const SMOKE_TESTING = appEnvironment.args.includes('--run-smoke-tests');
const DEBOUNCE_TIME = SMOKE_TESTING ? 30 : 1000;

const INSPECTION_DELAY = SMOKE_TESTING ? 30 : 250;

class CardForm extends ReactiveComponent {
    #editorCard;
    #editVersion = 0;
    #templateChange = Promise.resolve();
    #inspectionTimer;

    constructor() {
        super();
        this.save = this.save.debounce(DEBOUNCE_TIME);
    }

    connectedCallback() {
        this.unregisterExitSave = registerPendingSave(this.save);
        this.render();
        this.addEventListener('cm-field-changed', event => {
            this.#editVersion++;
            historySystem.push(this.projectCard, event)?.catch(error => {
                report('history', error, [this.projectCard, event.detail]);
                executeAction('set-status', 'failed');
            });
            executeAction('set-status', 'changes');
            this.save().catch(() => {});
            this.flushTemplateChange(event.detail);
        });

        onActiveCardChanged(editorCard => this.updateEditor(editorCard));
        this.bind();
    }

    flushTemplateChange({ faceId, fieldId, modelKey }) {
        if (modelKey || !isAutoTemplateField(fieldId)) return;
        if (needsAutoTemplateRefresh(this.editorCard[faceId]))
            this.save.flush().catch(() => {});
    }

    async updateEditor(editorCard) {
        if (editorCard && editorCard.baseCard === this.projectCard)
            return this.rebuildEditor(editorCard);
        await this.save.flush();
        this.editorCard = editorCard;
        this.projectCard = window.selectedProjectCard;
        pushState('card-form');
    }

    async rebuildEditor(editorCard) {
        const faceId = this.activeFaceId;
        const typeInput = this.focusedTypeInput;
        this.editorCard = editorCard;
        if (faceId === 'back' && this.hasBackFace) this.showFace(faceId);
        if (typeInput) await this.restoreTypeFocus(typeInput);
    }

    get activeFaceId() {
        const frontSection = this.querySelector(`div.face-front`);
        return frontSection.style.display !== 'none' ? 'front' : 'back';
    }

    get activeFaceElement() {
        const frontSection = this.querySelector(`div.face-front`);
        const backSection = this.querySelector(`div.face-back`);
        return frontSection.style.display !== 'none' ? frontSection  : backSection;
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        clearTimeout(this.#inspectionTimer);
        this.unregisterExitSave?.();
        this.hotkeys.forEach(binding => binding.remove());
    }

    bind() {
        this.hotkeys = [
            registerHotkey(
                'cards', 'toggle-card-form-section', () => L`Switch card editor section`,
                'Ctrl+;', () => focusOtherSection(this)
            ),
            registerHotkey(
                'cards', 'focus-card-name', () => L`Focus card name`, 'F6',
                () => this.focusCardName()
            )
        ];
        bindInspectionInteractions(this);
        registerAction('cancel-card-save', () => this.save.cancel());
        this.handleEvents('click', {
            toggleFront: () => this.toggleFace('front'),
            toggleBack: () => this.toggleFace('back'),
            removeBack: () => this.removeBackFace(),
            showPreview: () => pushState('preview-card'),
        });
        registerState('card-form', {
            onEnter: () => this.classList.add('open'),
            onExit: () => this.classList.remove('open'),
        });
    }

    focusCardName() {
        const faceForm = this.activeFaceElement.querySelector('cm-face-form');
        faceForm.focusNameField();
    }

    renderFaceToggleLabels() {
        this.toggleFrontButton.textContent = Object.hasOwn(this.editorCard, 'front')
            ? L`Front`
            : L`Add front face`;
        this.toggleBackButton.textContent = Object.hasOwn(this.editorCard, 'back')
            ? L`Back`
            : L`Add back face`;
    }

    render() {
        this.innerHTML = this.editorCard ? html : '';
        if (this.editorCard) this.renderFaceToggleLabels();
        this.faceForms.forEach(faceForm => {
            const faceId = faceForm.dataset.faceId;
            faceForm.face = this.editorCard[faceId];
        });
        this.bindInspections();
    }

    get inspectionPopup() {
        return this.querySelector('cm-inspection-popup');
    }

    get inspectionSummary() {
        return this.querySelector('.inspection-summary');
    }

    get inspectionFields() {
        return this.querySelectorAll('form-field');
    }

    bindInspections() {
        clearTimeout(this.#inspectionTimer);
        if (!this.editorCard || !window.activeGame?.cardInspector) return;
        const refresh = () => this.scheduleInspections();
        const game = window.activeGame;
        const { config, oracleAssistance, cardInspector } = game;
        this.watch('inspection-config', config, cardInspector.editorDisplayConfigKey,
                   refresh);
        const projectFields = [
            ...oracleAssistance.definitionFields, 'inspectionOverrides', 'illustrator'
        ];
        this.watch('inspection-project', window.activeProject, projectFields, refresh);
        for (const faceId of ['front', 'back']) {
            const face = this.editorCard[faceId];
            this.watch(`inspection-${faceId}`, face, null, refresh);
        }
        refresh();
    }

    scheduleInspections() {
        clearTimeout(this.#inspectionTimer);
        const refresh = () => this.refreshInspections();
        this.#inspectionTimer = setTimeout(refresh, INSPECTION_DELAY);
    }

    refreshInspections() {
        clearTimeout(this.#inspectionTimer);
        const game = window.activeGame;
        const project = window.activeProject;
        const card = this.editorCard;
        if (!game?.cardInspector || !project || !card || !this.isConnected) return;
        try {
            const { cardInspector, config } = game;
            const findings = cardInspector.inspect(card, project);
            const described = describeFindings(findings, game.inspections);
            const visible = cardInspector.editorFindings(described, project, config);
            this.inspectionPopup.close();
            presentInspections(visible, this.inspectionFields, this.inspectionSummary);
            this.emit('card-inspections-updated', {
                project, card: card.baseCard, findings: described
            });
            return described;
        } catch (error) {
            report('inspect', error, [this.editorCard]);
        }
    }

    get faceForms() {
        return this.querySelectorAll('cm-face-form, cm-options-form');
    }

    get toggleFrontButton() {
        return this.querySelector('.toggle-face-front');
    }

    get toggleBackButton() {
        return this.querySelector('.toggle-face-back');
    }

    set editorCard(value) {
        this.#editorCard = value;
        this.render();
    }

    get editorCard() {
        return this.#editorCard;
    }

    get hasBackFace() {
        return Object.prototype.hasOwnProperty.call(this.editorCard, 'back');
    }

    async addBackFace() {
        await this.save.flush();
        await executeAction('add-face', 'back');
    }

    async removeBackFace() {
        await this.save.flush();
        await executeAction('remove-face', 'back');
    }

    async toggleFace(faceId) {
        if (faceId === 'back' && !this.hasBackFace)
            await this.addBackFace();
        this.showFace(faceId);
    }

    showFace(faceId) {
        this.inspectionPopup?.close();
        const frontSection = this.querySelector(`div.face-front`);
        const backSection = this.querySelector(`div.face-back`);
        toggleDisplay(faceId === 'front', frontSection, backSection);
        this.toggleFrontButton.variant = faceId === 'front' ? 'primary' : 'default';
        this.toggleBackButton.variant = faceId === 'front' ? 'default' : 'primary';
    }

    isEditing(card) {
        return this.projectCard === card && selectedProjectCard === card;
    }

    getTemplateField(faceId) {
        const form = [...this.faceForms].find(form =>
            form.localName === 'cm-face-form' && form.dataset.faceId === faceId
        );
        return form?.templateField;
    }

    get focusedTypeInput() {
        const input = document.activeElement;
        if (!this.contains(input) || input?.localName !== 'sl-input') return null;
        return isAutoTemplateField(input.name) ? input : null;
    }

    async restoreTypeFocus(previous) {
        const input = this.activeFaceElement.querySelector(
            `cm-face-form sl-input[name="${previous.name}"]`
        );
        if (!input) return;
        await input.updateComplete;
        if (!input.isConnected || document.activeElement !== document.body) return;
        input.focus();
        const { selectionStart, selectionEnd } = previous.input;
        input.setSelectionRange(selectionStart, selectionEnd);
    }

    async focusTemplateButton(card, faceId) {
        if (!this.isEditing(card)) return;
        const button = this.getTemplateField(faceId)?.button;
        if (!button) return;
        await button.updateComplete;
        if (button.isConnected) button.focus();
    }

    get templateChange() {
        return this.#templateChange;
    }

    changeTemplate(card, faceId, value) {
        this.#templateChange = this.applyTemplateChange(card, faceId, value);
        return this.#templateChange;
    }

    async applyTemplateChange(card, faceId, value) {
        if (!this.isEditing(card)) return;
        this.inert = true;
        await this.replaceTemplate(card, faceId, value)
            .finally(() => { this.inert = false; });
    }

    async replaceTemplate(card, faceId, value) {
        await flushPendingCardSaves();
        if (!this.isEditing(card)) return;
        const field = this.getTemplateField(faceId);
        if (!field || field.selectedTemplate === value) return;
        field.applyChange(value);
        await flushPendingCardSaves();
        if (!this.isEditing(card) || !field.isConnected || field.value !== value)
            return;
        await executeAction('change-template', faceId, value);
    }

    async save() {
        const card = this.projectCard;
        const editVersion = this.#editVersion;
        try {
            executeAction('set-status', 'saving');
            await saveCard(this.editorCard, card);
            await refreshAutoTemplate(card, () => this.#editVersion === editVersion);
            executeAction('set-status', 'saved');
        } catch (error) {
            executeAction('set-status', 'failed');
            report('save', error, [this.editorCard, this.projectCard]);
            log('state').error(error);
            throw error;
        }
    }
}

customElements.define('cm-card-form', CardForm);
