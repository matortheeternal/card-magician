export function findChoice(choices, id) {
    for (const choice of choices ?? []) {
        if (choice.id === id) return choice;
        const nested = findChoice(choice.items, id);
        if (nested) return nested;
    }
}

function autoFieldsById(fields) {
    const autoFields = new Map();
    for (const field of fields)
        if (field.options) autoFields.set(field.id, field);
    return autoFields;
}

function resolveValue(field, value, view) {
    const choice = findChoice(field.options, value);
    return choice?.compute ? choice.compute(view) : value;
}

export function resolvedView(face, fields) {
    const autoFields = autoFieldsById(fields);
    return new Proxy(face, {
        get(target, prop, receiver) {
            const value = Reflect.get(target, prop, receiver);
            const field = autoFields.get(prop);
            return field ? resolveValue(field, value, receiver) : value;
        }
    });
}

export function resolveFields(face, fields) {
    const view = resolvedView(face, fields);
    const resolved = {};
    for (const id of autoFieldsById(fields).keys()) resolved[id] = view[id];
    return resolved;
}
