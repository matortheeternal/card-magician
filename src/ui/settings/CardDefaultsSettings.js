import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import {
    buildTemplateOptionIndex, indexedOptionFields
} from '../../domain/template/templateOptionIndex.js';
import { compatibleOptionValue } from '../../domain/card/cardOptionValues.js';
import { getDefaultValue } from '../systems/fieldSystem.js';
import { resolveFieldComponent } from '../systems/fieldComponentRegistry.js';
import { templateLabel } from '../modals/templatePickerModal/templateLabels.js';
import { esc, escapeHTML } from '../../shared/htmlUtils.js';
import '../components/preferredTemplateFamily/PreferredTemplateFamily.js';

const L = localize('card-defaults');
const ALL_TEMPLATES = 'all';
const TEMPLATE_DEFAULT = 'template-default';
const SELECT_TYPES = new Set(['select', 'nested-menu', 'radio']);
const TEXT_INPUT_TYPES = new Set(['input', 'number', 'textarea']);

function scopeField(templates) {
    return {
        id: 'scope',
        label: L`Apply to`,
        type: 'select',
        options: [
            { id: ALL_TEMPLATES, name: L`All templates` },
            ...templates.map(template => ({
                id: `template:${template.id}`,
                name: templateLabel(template)
            }))
        ]
    };
}

function editableFields(index, templateId) {
    return indexedOptionFields(index, templateId)
        .filter(field => resolveFieldComponent(field));
}

function choiceName(choice) {
    return choice.name ?? choice.label ?? escapeHTML(String(choice.id));
}

function findChoice(choices, value) {
    for (const choice of choices ?? []) {
        if (!choice.items && choice.id === value) return choice;
        const nestedChoice = findChoice(choice.items, value);
        if (nestedChoice) return nestedChoice;
    }
}

function effectiveDefault(field, projectDefaults) {
    const projectValue = Object.hasOwn(projectDefaults ?? {}, field.id)
        ? compatibleOptionValue(field, projectDefaults[field.id])
        : undefined;
    const value = projectValue ?? getDefaultValue(field);
    const choice = findChoice(field.options, value);
    const name = choice ? choiceName(choice) : L`No selection`;
    return { value, name };
}

function sharedDefault(fields, projectDefaults) {
    const defaults = fields.map(field => effectiveDefault(field, projectDefaults));
    const first = defaults[0];
    if (defaults.every(({ value, name }) => value === first.value && name === first.name))
        return first;
    return { name: L`Multiple values` };
}

function choicesWithoutDefault(choices, defaultValue) {
    const result = [];
    for (const choice of choices ?? []) {
        if (defaultValue !== undefined && choice.id === defaultValue && !choice.items)
            continue;
        if (!choice.items) {
            result.push({ ...choice, name: choiceName(choice) });
            continue;
        }
        const items = choicesWithoutDefault(choice.items, defaultValue);
        if (items.length) result.push({ ...choice, items });
    }
    return result;
}

function selectChoices(field, projectDefaults, selectedValue) {
    const fallback = sharedDefault(field.sourceFields, projectDefaults);
    if (fallback.value === undefined) {
        return [
            { id: TEMPLATE_DEFAULT, name: fallback.name },
            ...choicesWithoutDefault(field.options)
        ];
    }
    const matchesOverride = selectedValue === fallback.value;
    const name = matchesOverride ? L`Restore default` : L`${fallback.name} (default)`;
    const omittedValue = matchesOverride ? undefined : fallback.value;
    return [
        { id: TEMPLATE_DEFAULT, name },
        ...choicesWithoutDefault(field.options, omittedValue)
    ];
}

function settingsField(field, projectDefaults, selectedValue) {
    const definition = { ...field, label: field.label ?? field.id, onChange: undefined };
    if (!SELECT_TYPES.has(field.type)) return definition;
    return {
        ...definition,
        type: field.type === 'radio' ? 'select' : field.type,
        sourceChoices: field.options,
        options: selectChoices(field, projectDefaults, selectedValue)
    };
}

function groupLabel(part) {
    if (!part) return L`Shared card parts`;
    const label = part.label ?? part.id.split('/').pop().separate();
    return L([label]);
}

function groupFields(fields) {
    const groups = new Map();
    for (const field of fields) {
        const part = field.parts.length === 1 ? field.parts[0] : null;
        const key = part?.id ?? null;
        if (!groups.has(key)) groups.set(key, { label: groupLabel(part), fields: [] });
        groups.get(key).fields.push(field);
    }
    return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
}

function usesBlankForInheritance(field) {
    return field.default !== null && TEXT_INPUT_TYPES.has(field.type ?? 'input');
}

function isOptional(field) {
    return !SELECT_TYPES.has(field.type) && !usesBlankForInheritance(field);
}

function unsetValue(field) {
    if (SELECT_TYPES.has(field.type)) return TEMPLATE_DEFAULT;
    return usesBlankForInheritance(field) ? '' : null;
}

function fieldsByType(fields) {
    const rows = new Map();
    for (const field of fields) {
        const type = field.type ?? 'input';
        if (!rows.has(type)) rows.set(type, []);
        rows.get(type).push(field);
    }
    return [...rows.keys()].sort().reverse().map(type => rows.get(type));
}

function renderOptionField(field) {
    const optional = isOptional(field) ? 'optional' : '';
    const fieldId = esc(escapeHTML(field.id));
    return `<form-field field-id="${fieldId}" model-key="options" ${optional}>
            </form-field>`;
}

function renderTypeRow(fields) {
    return `<div>${fields.map(renderOptionField).join('')}</div>`;
}

function renderGroup({ label, fields }, index) {
    const headingId = `cm-card-defaults-group-${index}`;
    return `<form-group class="with-border" role="group" aria-labelledby="${headingId}">
                <h2 id="${headingId}">${escapeHTML(label)}</h2>
                ${fieldsByType(fields).map(renderTypeRow).join('')}
            </form-group>`;
}

export default class CardDefaultsSettings extends CardMagicianSettings {
    static id = 'cm-card-defaults-settings';
    static parentId = 'cm-project-settings';
    static label = L`Card Defaults`;
    static groupWeight = 190;

    static hide() {
        return !window.activeProject
            || !buildTemplateOptionIndex(window.activeGame?.id).options.size;
    }

    static search(query) {
        const index = buildTemplateOptionIndex(window.activeGame?.id);
        return [scopeField(index.templates), ...editableFields(index)].filter(field =>
            this.fieldMatches(field, query)
        );
    }

    connectedCallback() {
        this.project = window.activeProject;
        this.index = buildTemplateOptionIndex(window.activeGame?.id);
        this.model = { scope: ALL_TEMPLATES, options: {} };
        this.fields = [scopeField(this.index.templates)];
        super.connectedCallback();
    }

    get templateId() {
        if (this.model.scope === ALL_TEMPLATES) return null;
        return this.model.scope.slice('template:'.length);
    }

    get optionsContainer() {
        return this.querySelector('section');
    }

    get selectedDefaults() {
        if (!this.templateId) return this.project.cardOptionDefaults;
        return this.project.templateOptionDefaults?.[this.templateId];
    }

    getFields(modelKey) {
        return modelKey === 'options' ? this.optionFields : this.fields;
    }

    bind() {
        this.on('cm-field-changed', ({ detail }) => this.updateDefault(detail));
    }

    updateDefault({ fieldId, modelKey, newValue }) {
        if (!modelKey && fieldId === 'scope') return this.renderOptions();
        this.saveDefault(fieldId, newValue);
        this.emit('project-changed');
        this.refreshRestoredChoices(fieldId, newValue);
    }

    refreshRestoredChoices(id, value) {
        if (value !== TEMPLATE_DEFAULT) return;
        const field = this.optionFields.find(option => option.id === id);
        if (!SELECT_TYPES.has(field?.type)) return;
        const projectDefaults = this.templateId ? this.project.cardOptionDefaults : null;
        const source = { ...field, options: field.sourceChoices };
        field.options = selectChoices(source, projectDefaults, value);
        changed(field);
    }

    saveDefault(id, value) {
        const field = this.optionFields.find(field => field.id === id);
        if (value === unsetValue(field)) {
            const defaults = this.selectedDefaults;
            if (defaults) delete defaults[id];
            this.removeEmptyTemplateDefaults();
            return;
        }
        const defaults = this.ensureDefaults();
        Object.defineProperty(defaults, id, {
            value, enumerable: true, writable: true, configurable: true
        });
    }

    ensureDefaults() {
        if (!this.templateId) return this.project.cardOptionDefaults ??= {};
        const templates = this.project.templateOptionDefaults ??= {};
        return templates[this.templateId] ??= {};
    }

    removeEmptyTemplateDefaults() {
        if (!this.templateId || !this.selectedDefaults) return;
        if (!Object.keys(this.selectedDefaults).length)
            delete this.project.templateOptionDefaults[this.templateId];
    }

    renderOptions() {
        const templateId = this.templateId;
        const defaults = this.selectedDefaults;
        const fields = editableFields(this.index, templateId);
        const inheritedDefaults = templateId ? this.project.cardOptionDefaults : null;
        this.model.options = Object.fromEntries(fields.map(field => {
            const value = Object.hasOwn(defaults ?? {}, field.id)
                ? compatibleOptionValue(field, defaults[field.id])
                : undefined;
            return [field.id, value ?? unsetValue(field)];
        }));
        this.optionFields = fields.map(field =>
            settingsField(field, inheritedDefaults, this.model.options[field.id])
        );
        if (!fields.length) {
            this.optionsContainer.innerHTML = `<div class="no-content-prompt">
                <h2>${L`No card options are available for this template.`}</h2>
            </div>`;
            return;
        }
        this.optionsContainer.innerHTML = groupFields(this.optionFields)
            .map(renderGroup).join('');
    }

    render() {
        this.innerHTML = '<form-field field-id="scope"></form-field><section></section>';
        this.renderOptions();
    }
}

registerSettings(CardDefaultsSettings);
