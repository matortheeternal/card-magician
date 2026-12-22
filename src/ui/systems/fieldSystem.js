import ImageFieldValue from '../../domain/card/ImageFieldValue.js';
import {
    compatibleOptionValue, isChoiceField
} from '../../domain/card/cardOptionValues.js';

function firstOption(field) { return field.options?.[0]?.id || null; }

const INITIAL_VALUES = new Map([
    ['checkboxlist', () => ({})],
    ['select', firstOption],
    ['nested-menu', firstOption],
    ['multiselect', () => []],
    ['image', () => new ImageFieldValue()]
]);

export function getInitialValue(field) {
    const createValue = INITIAL_VALUES.get(field.type);
    if (!createValue) return '';
    return createValue(field);
}

export function getDefaultValue(field) {
    if (Object.hasOwn(field, 'default')) return field.default;
    return getInitialValue(field);
}

export function knownFieldValue(field, value) {
    if (!isChoiceField(field)) return value;
    return compatibleOptionValue(field, value) ?? getDefaultValue(field);
}

export function isMissing(value) {
    return value === undefined || value === null || value === '';
}

export function initializeFields(fields, obj = {}) {
    for (const field of fields) {
        if (field.virtual) continue;
        if (!isMissing(obj[field.id])) continue;
        obj[field.id] = getDefaultValue(field);
    }
    return obj;
}
