import { resolveFaceTemplate } from '../template/templateRegistry.js';

export function applyTemplateFieldValues(card, faceKeys) {
    for (const key of faceKeys) {
        const fieldValues = resolveFaceTemplate(card[key])?.fieldValues;
        if (fieldValues) card[key] = { ...card[key], ...fieldValues };
    }
}
