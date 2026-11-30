import { buildCardFace, getFaceKeys } from './cardBuilder.js';
import { compatibleOptionValue } from './cardOptionValues.js';

function defaultValue(option, defaults) {
    for (const scope of defaults) {
        if (!scope || !Object.hasOwn(scope, option.id)) continue;
        const value = compatibleOptionValue(option, scope[option.id]);
        if (value !== undefined) return value;
    }
}

function missingOptions(model, data, defaults) {
    const values = new Map();
    for (const option of model.options) {
        const { id } = option;
        if (Object.hasOwn(data, id) || option.override) continue;
        const value = defaultValue(option, defaults);
        if (value !== undefined) values.set(id, value);
    }
    return Object.fromEntries(values);
}

function collectDefaults(face, data, defaults) {
    const values = missingOptions(face, data, defaults);
    for (const subcard of face.subcards) {
        const subcardData = data[subcard.id] ?? {};
        const options = missingOptions(subcard, subcardData, defaults);
        if (Object.keys(options).length)
            values[subcard.id] = { ...subcardData, ...options };
    }
    return values;
}

async function defaultsForFace(card, key, project) {
    const data = card[key];
    const face = await buildCardFace({ ...card, [key]: { ...data } }, key);
    try {
        const templateId = face.resolvedTemplate.id;
        const defaults = [
            project.templateOptionDefaults?.[templateId], project.cardOptionDefaults
        ];
        return collectDefaults(face, data, defaults);
    } finally {
        face.dispose();
    }
}

export async function initializeProjectOptionDefaults(
    card, project, faceKeys = getFaceKeys(card)
) {
    const hasProjectDefaults = Object.keys(project.cardOptionDefaults ?? {}).length;
    const hasTemplateDefaults = Object.keys(project.templateOptionDefaults ?? {}).length;
    if (!hasProjectDefaults && !hasTemplateDefaults) return;
    for (const key of faceKeys) {
        const values = await defaultsForFace(card, key, project);
        if (Object.keys(values).length) card[key] = { ...card[key], ...values };
    }
}
