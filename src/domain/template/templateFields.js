import { getModuleClass } from './moduleRegistry.js';

const report = createReporter({ unit: 'templateFields' });
const cachedFields = new Map();
const cachedOptions = new Map();

function modulePartFields(path, method) {
    const Module = getModuleClass(path);
    if (!Module) return [];
    try {
        return Module[method]();
    } catch (error) {
        report(method, error, [path]);
        return [];
    }
}

function moduleFields(path) {
    return [
        ...modulePartFields(path, 'createFields'),
        ...modulePartFields(path, 'createOptions')
    ];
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

export function templateOptions(template, subcardKey = null) {
    const key = `${template.id}:${subcardKey ?? ''}`;
    if (!cachedOptions.has(key)) {
        const paths = modulePaths(template, subcardKey);
        cachedOptions.set(key, paths.flatMap(path =>
            modulePartFields(path, 'createOptions')
        ));
    }
    return cachedOptions.get(key);
}
