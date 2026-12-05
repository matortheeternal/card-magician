import { getTemplates } from '../../template/templateRegistry.js';
import { templateFields } from '../../template/templateFields.js';

let index = null;

function addOptionFields(fields, optionFieldIds) {
    for (const field of fields)
        if (field.options) optionFieldIds.add(field.id);
}

function addTemplate(template, optionFieldIds, subcardKeys) {
    const keys = Object.keys(template.subcards ?? {});
    for (const key of keys) subcardKeys.add(key);
    for (const key of [null, ...keys])
        addOptionFields(templateFields(template, key), optionFieldIds);
}

function buildIndex() {
    const optionFieldIds = new Set();
    const subcardKeys = new Set();
    const templates = getTemplates();
    for (const template of templates) addTemplate(template, optionFieldIds, subcardKeys);
    return { optionFieldIds, subcardKeys, isEmpty: !templates.length };
}

function currentIndex() {
    if (!index || index.isEmpty) index = buildIndex();
    return index;
}

export function isOptionFieldId(id) {
    return currentIndex().optionFieldIds.has(id);
}

export function isSubcardKey(key) {
    return currentIndex().subcardKeys.has(key);
}
