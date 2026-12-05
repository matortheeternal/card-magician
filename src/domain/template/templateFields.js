import { getModuleClass } from './moduleRegistry.js';

const report = createReporter({ unit: 'templateFields' });
const cachedFields = new Map();

function moduleFields(path) {
    const Module = getModuleClass(path);
    if (!Module) return [];
    try {
        return [...Module.createFields(), ...Module.createOptions()];
    } catch (error) {
        report('moduleFields', error, [path]);
        return [];
    }
}

function modulePaths(template, subcardKey) {
    return subcardKey ? template.subcards?.[subcardKey] ?? [] : template.card ?? [];
}

export function templateFields(template, subcardKey = null) {
    const key = `${template.id}:${subcardKey ?? ''}`;
    if (!cachedFields.has(key))
        cachedFields.set(key, modulePaths(template, subcardKey).flatMap(moduleFields));
    return cachedFields.get(key);
}
