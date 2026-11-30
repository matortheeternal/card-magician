import { getModuleClass } from './moduleRegistry.js';
import { getGameTemplates } from './templateRegistry.js';

const report = createReporter({ unit: 'templateOptionIndex' });

function optionPartFamily(Module) {
    let family = Module.moduleMetadata;
    for (let parent = Object.getPrototypeOf(Module); parent?.moduleMetadata;
        parent = Object.getPrototypeOf(parent)) {
        if (!Object.hasOwn(parent, 'moduleMetadata')) continue;
        if (Object.hasOwn(parent, 'createOptions')) family = parent.moduleMetadata;
    }
    return family;
}

function moduleOptions(path) {
    const Module = getModuleClass(path);
    if (!Module) return [];
    try {
        const part = Module.moduleMetadata;
        const family = optionPartFamily(Module);
        return (Module.createOptions() ?? []).map(field => ({ field, part, family }));
    } catch (error) {
        report('createOptions', error, [path]);
        return [];
    }
}

function optionsForTemplate(template, modules) {
    const paths = new Set([
        ...(template.card ?? []),
        ...Object.values(template.subcards ?? {}).flat()
    ]);
    return [...paths].flatMap(path => {
        if (!modules.has(path)) modules.set(path, moduleOptions(path));
        return modules.get(path);
    });
}

function indexTemplate(options, template, modules) {
    for (const definition of optionsForTemplate(template, modules)) {
        const { id, override } = definition.field;
        if (!id || override) continue;
        if (!options.has(id)) options.set(id, new Map());
        const definitions = options.get(id);
        if (!definitions.has(template.id)) definitions.set(template.id, []);
        definitions.get(template.id).push(definition);
    }
}

export function buildTemplateOptionIndex(gameId) {
    const templates = getGameTemplates(gameId);
    const modules = new Map();
    const options = new Map();
    for (const template of templates) indexTemplate(options, template, modules);
    return { templates, options };
}

function mergeChoice(merged, choice) {
    if (choice.separator) return;
    const key = choice.items ? `group:${choice.name}` : `choice:${choice.id}`;
    if (!choice.items) {
        if (!merged.has(key)) merged.set(key, choice);
        return;
    }
    const previous = merged.get(key)?.items ?? [];
    const items = mergeChoices([...previous, ...choice.items]);
    merged.set(key, { ...choice, items });
}

function mergeChoices(choices) {
    const merged = new Map();
    for (const choice of choices) mergeChoice(merged, choice);
    return [...merged.values()];
}

function mergeDefinitions(definitions) {
    const first = definitions[0];
    if (!first.options) return first;
    const choices = definitions
        .filter(option => option.type === first.type)
        .flatMap(option => option.options ?? []);
    return { ...first, options: mergeChoices(choices) };
}

export function indexedOptionFields(index, templateId) {
    const fields = [];
    for (const definitions of index.options.values()) {
        const options = templateId
            ? definitions.get(templateId)
            : [...definitions.values()].flat();
        if (!options?.length) continue;
        const parts = new Map();
        for (const { part, family } of options) {
            const group = templateId ? part : family;
            parts.set(group.id, group);
        }
        const sourceFields = options.map(option => option.field);
        const field = mergeDefinitions(sourceFields);
        fields.push({
            ...field,
            parts: [...parts.values()],
            sourceFields: sourceFields.filter(option => option.type === field.type)
        });
    }
    return fields;
}
