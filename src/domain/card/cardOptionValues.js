const CHOICE_TYPES = new Set(['select', 'nested-menu', 'radio']);

function hasChoice(choices, id) {
    return choices?.some(choice => {
        if (choice.disabled || choice.separator) return false;
        if (choice.items) return hasChoice(choice.items, id);
        return choice.id === id;
    });
}

function selectedValue(option, value) {
    if (hasChoice(option.options, value)) return value;
}

function selectedValues(option, value) {
    if (!Array.isArray(value)) return;
    if (value.every(id => hasChoice(option.options, id))) return [...value];
}

function checkboxValues(option, value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    const entries = Object.entries(value).filter(([id, checked]) =>
        typeof checked === 'boolean' && hasChoice(option.options, id)
    );
    if (entries.length) return { ...option.default, ...Object.fromEntries(entries) };
}

function numberValue(option, value) {
    if (value === '') return value;
    if (typeof value !== 'number' && typeof value !== 'string') return;
    const number = Number(value);
    if (!Number.isFinite(number) || number < option.min || number > option.max) return;
    return value;
}

function scalarValue(option, value) {
    if (typeof value === 'string' || typeof value === 'boolean'
        || Number.isFinite(value)) return value;
}

const OPTION_VALUES = new Map([
    ['select', selectedValue],
    ['nested-menu', selectedValue],
    ['radio', selectedValue],
    ['multiselect', selectedValues],
    ['checkboxlist', checkboxValues],
    ['number', numberValue]
]);

export function isChoiceField(field) {
    return CHOICE_TYPES.has(field.type);
}

export function compatibleOptionValue(option, value) {
    const resolve = OPTION_VALUES.get(option.type) ?? scalarValue;
    return resolve(option, value);
}
