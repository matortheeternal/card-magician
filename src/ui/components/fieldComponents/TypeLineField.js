import FieldComponent from './FieldComponent.js';
import { markInspectionTarget } from './inspectionTargets.js';
import { renderTypeLineBar } from './typeLineBar.js';
import { emit, esc } from '../../../shared/htmlUtils.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';

const L = localize('type-line');
const BAR_UPDATE_DEBOUNCE = 120;

function fallbackFormat(superType, subType) {
    const left = String(superType ?? '').trim();
    const right = String(subType ?? '').trim();
    if (!left && !right) return '';
    if (!right) return left;
    return `${left} — ${right}`;
}

function fallbackParse(raw) {
    const [left = '', ...rest] = String(raw ?? '').split('—');
    return {
        superType: left.trim(),
        subType: rest.join(' ').trim()
    };
}

export default class TypeLineField extends FieldComponent {
    static tagName = 'cm-type-line';
    #inspectionFindings = [];
    #open = false;
    #expanded = false;
    #creatureMode = null;
    #query = '';
    #sections = [];
    #editingText = false;
    #renderBarTimer = null;

    static matches(field) {
        return field.type === 'typeLine';
    }

    get assistance() { return window.activeGame?.typeLineAssistance ?? null; }
    get superTypeField() { return this.field?.superTypeField ?? 'superType'; }
    get subTypeField() { return this.field?.subTypeField ?? 'subType'; }
    get input() { return this.querySelector('ltc-input'); }
    get bar() { return this.querySelector('.type-line-bar'); }

    get fieldIds() {
        return [this.field?.id, this.superTypeField, this.subTypeField].filter(Boolean);
    }

    get inspectionButton() {
        return this.input?.querySelector('ltc-button[data-slot="suffix"]');
    }

    get value() {
        if (!this.model) return { superType: '', subType: '' };
        return {
            superType: this.model[this.superTypeField] ?? '',
            subType: this.model[this.subTypeField] ?? ''
        };
    }

    set value(next) {
        if (!this.model) return;
        const superType = next?.superType ?? '';
        const subType = next?.subType ?? '';
        const superChanged = this.model[this.superTypeField] !== superType;
        const subChanged = this.model[this.subTypeField] !== subType;
        this.model[this.superTypeField] = superType;
        this.model[this.subTypeField] = subType;
        if (superChanged) changed(this.model, this.superTypeField);
        if (subChanged) changed(this.model, this.subTypeField);
    }

    disconnectedCallback() {
        this.cancelScheduledBarRender();
        super.disconnectedCallback();
    }

    setModelAndField(model, field) {
        super.setModelAndField(model, field);
        const watchKeys = this.assistance?.watchFields
            ?? [this.superTypeField, this.subTypeField];
        this.watch('type-line-model', this.model, watchKeys, () => {
            if (this.#editingText) return;
            this.loadValue();
            if (this.#open) this.scheduleRenderBar();
        });
    }

    bind() {
        this.on('input', () => this.handleInput());
        this.on('ltc-clear', () => this.handleClear());
        this.addEventListener('focusin', () => this.openBar());
        this.addEventListener('focusout', () => this.scheduleClose());
        this.addEventListener('keydown', event => this.handleKeyDown(event));
        this.addEventListener('pointerdown', event => this.handleBarPointerDown(event));
        this.addEventListener('click', event => this.handleBarClick(event));
    }

    setInspectionFindings(findings) {
        this.#inspectionFindings = findings;
        this.renderInspectionWarning();
    }

    createInspectionButton() {
        const button = document.createElement('ltc-button');
        button.variant = 'icon';
        button.dataset.slot = 'suffix';
        button.setAttribute('aria-label', L`Inspection warning`);
        button.setAttribute('aria-haspopup', 'dialog');
        const icon = document.createElement('ltc-icon');
        icon.name = 'exclamation-triangle';
        button.append(icon);
        (this.input.querySelector(':scope > .ltc-input-box') ?? this.input)
            .append(button);
        return button;
    }

    renderInspectionWarning() {
        if (!this.input) return;
        const findings = this.#inspectionFindings;
        this.input.classList.toggle('inspection-warning', findings.length > 0);
        if (!findings.length) {
            this.inspectionButton?.remove();
            return;
        }
        const button = this.inspectionButton ?? this.createInspectionButton();
        markInspectionTarget(button, findings);
    }

    formatValue({ superType, subType }) {
        if (this.assistance) return this.assistance.format(superType, subType);
        return fallbackFormat(superType, subType);
    }

    parseValue(raw) {
        if (this.assistance) return this.assistance.parse(raw);
        return fallbackParse(raw);
    }

    render() {
        if (!this.model || !this.field) return;
        this.innerHTML = (
            `<ltc-input
                size="small"
                clearable
                name="${esc(this.field.id)}"
                label="${esc(this.field.label)}"
                placeholder="${esc(this.field.placeholder || '')}"
                autocomplete="off"
            ></ltc-input>
            <div class="type-line-bar" hidden></div>`
        );
        this.loadValue();
        this.renderInspectionWarning();
        this.renderBar();
    }

    loadValue() {
        if (!this.input) return;
        this.input.value = this.formatValue(this.value);
    }

    openBar() {
        if (this.#open) return;
        this.#open = true;
        this.assistance?.invalidateProjectCache?.();
        this.renderBar();
    }

    scheduleClose() {
        requestAnimationFrame(() => {
            if (!this.isConnected || this.contains(document.activeElement)) return;
            this.#open = false;
            this.#query = '';
            this.loadValue();
            this.renderBar();
        });
    }

    handleKeyDown(event) {
        if (event.key !== 'Escape' || !this.#open) return;
        this.#open = false;
        this.renderBar();
    }

    handleBarPointerDown(event) {
        if (!event.target.closest('.type-line-bar')) return;
        event.preventDefault();
    }

    handleBarClick(event) {
        const modeToggle = event.target.closest('[data-mode-toggle]');
        if (modeToggle) {
            this.#creatureMode = modeToggle.dataset.modeToggle;
            this.#expanded = false;
            this.renderBar();
            return;
        }
        const toggle = event.target.closest('[data-toggle-expand]');
        if (toggle) {
            this.#expanded = !this.#expanded;
            this.renderBar();
            return;
        }
        const chip = event.target.closest('button.type-chip');
        if (!chip) return;
        const section = this.#sections[Number(chip.dataset.section)];
        const choice = section?.items[Number(chip.dataset.index)];
        if (!choice) return;
        this.selectChoice(choice);
    }

    selectChoice(choice) {
        if (!this.assistance) return;
        const current = this.value;
        const next = this.assistance.applyChoice(
            current.superType, current.subType, choice,
            { query: this.#query, project: window.activeProject }
        );
        this.#query = '';
        this.#expanded = false;
        this.#creatureMode = null;
        this.commitChange(next, { historyBoundary: true });
        this.loadValue();
        this.renderBar();
        this.input?.focus();
    }

    handleInput() {
        if (!this.input) return;
        const raw = this.input.value;
        const normalized = this.assistance ? this.assistance.normalizeInput(raw) : raw;
        if (normalized !== raw) this.input.value = normalized;
        this.#query = this.assistance ? this.assistance.extractQuery(normalized) : '';
        this.#editingText = true;
        const parsed = this.parseValue(normalized);
        this.commitChange({ superType: parsed.superType, subType: parsed.subType });
        this.#editingText = false;
        this.#open = true;
        this.scheduleRenderBar();
    }

    handleClear() {
        this.#query = '';
        this.#expanded = false;
        this.#creatureMode = null;
        this.commitChange({ superType: '', subType: '' }, { historyBoundary: true });
        this.loadValue();
        this.#open = true;
        this.renderBar();
        this.input?.focus();
    }

    commitChange(next, { historyBoundary = false } = {}) {
        const previous = this.value;
        if (previous.superType === next.superType && previous.subType === next.subType)
            return;
        this.value = next;
        this.field.onChange?.(this.model, next);
        const detail = {
            fieldId: this.field.id,
            oldValue: previous,
            newValue: next
        };
        if (historyBoundary) detail.historyBoundary = true;
        emit(this, 'cm-field-changed', detail);
    }

    cancelScheduledBarRender() {
        if (!this.#renderBarTimer) return;
        clearTimeout(this.#renderBarTimer);
        this.#renderBarTimer = null;
    }

    scheduleRenderBar() {
        this.cancelScheduledBarRender();
        this.#renderBarTimer = setTimeout(() => {
            this.#renderBarTimer = null;
            this.renderBar();
        }, BAR_UPDATE_DEBOUNCE);
    }

    hideBar() {
        this.bar.hidden = true;
        this.bar.innerHTML = '';
    }

    renderBar() {
        this.cancelScheduledBarRender();
        if (!this.bar) return;
        if (!this.#open || !this.assistance) return this.hideBar();
        const current = this.value;
        const result = this.assistance.getSuggestions({
            face: this.model,
            superType: current.superType,
            subType: current.subType,
            query: this.#query,
            expanded: this.#expanded,
            creatureMode: this.#creatureMode,
            project: window.activeProject
        });
        this.#sections = result.sections.filter(section => section.items.length > 0);
        const markup = renderTypeLineBar(this.#sections, {
            expanded: this.#expanded
        });
        if (!markup) return this.hideBar();
        this.bar.hidden = false;
        this.bar.innerHTML = markup;
    }

    inputValue(value) {
        if (value && typeof value === 'object') {
            this.commitChange({
                superType: value.superType ?? '',
                subType: value.subType ?? ''
            });
            this.loadValue();
            return;
        }
        this.input.value = value ?? '';
        this.handleInput();
    }

    inputSuperType(superType) {
        this.commitChange({ superType: superType ?? '', subType: this.value.subType });
        this.loadValue();
    }

    inputSubType(subType) {
        this.commitChange({ superType: this.value.superType, subType: subType ?? '' });
        this.loadValue();
    }
}

registerField(TypeLineField);
