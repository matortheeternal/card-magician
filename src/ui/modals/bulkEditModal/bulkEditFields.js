import {
    buildTemplateOptionIndex, indexedOptionFields
} from '../../../domain/template/templateOptionIndex.js';
import { resolveFieldComponent } from '../../systems/fieldComponentRegistry.js';
import { AUTO_TEMPLATE } from '../../../domain/template/autoTemplate.js';
import { getGameTemplates } from '../../../domain/template/templateRegistry.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import { templateLabel } from '../templatePickerModal/templateLabels.js';

const L = localize('automate-modal');

function select(id, label, options) {
    return { id, label, type: 'select', compact: true, options };
}

export const ACTION_FIELDS = {
    template: ['face', 'template'],
    option: ['face', 'option', 'value'],
    addTag: ['tag'],
    removeTag: ['tag'],
    clearTags: [],
    clearNotes: [],
    findReplace: ['face', 'targetField', 'findText', 'replaceText']
};

export function optionFields(game) {
    return indexedOptionFields(buildTemplateOptionIndex(game.id))
        .filter(field => resolveFieldComponent(field))
        .sort((a, b) => (a.label ?? a.id).localeCompare(b.label ?? b.id));
}

export function bulkEditFields(game, options) {
    return [
        select('action', L`Action`, [
            { id: 'template', name: L`Change template` },
            { id: 'option', name: L`Set a template option` },
            { id: 'addTag', name: L`Add a tag` },
            { id: 'removeTag', name: L`Remove a tag` },
            { id: 'clearTags', name: L`Clear tags` },
            { id: 'clearNotes', name: L`Clear notes` },
            { id: 'findReplace', name: L`Find and replace` }
        ]),
        select('face', L`Card face`, [
            { id: 'front', name: L`Front` },
            { id: 'back', name: L`Back` },
            { id: 'both', name: L`Both` }
        ]),
        select('template', L`New template`, [
            ...getGameTemplates(game.id).map(template => ({
                id: template.id, name: templateLabel(template)
            })),
            { id: AUTO_TEMPLATE, name: L`Automatic` }
        ]),
        select('option', L`Template option`, options.map(field => ({
            id: field.id, name: escapeHTML(field.label ?? field.id)
        }))),
        { id: 'tag', label: L`Tag` },
        select('targetField', L`Field`, [
            { id: 'name', name: L`Name` },
            { id: 'superType', name: L`Super Type` },
            { id: 'subType', name: L`Sub Type` },
            { id: 'rulesText', name: L`Rules Text` }
        ]),
        { id: 'findText', label: L`Find text` },
        { id: 'replaceText', label: L`Replace with (optional)` }
    ];
}
