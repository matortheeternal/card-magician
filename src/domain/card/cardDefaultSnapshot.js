import { AUTO_TEMPLATE } from '../template/autoTemplate.js';
import { resolveFaceTemplate } from '../template/templateRegistry.js';
import { templateFields, templateOptions } from '../template/templateFields.js';
import { getDefaultValue, isMissing } from '../../ui/systems/fieldSystem.js';
import { findChoice } from './autoChoices.js';
import { getFaceKeys } from './cardBuilder.js';

function resolveProjectDefault(projectDefault, project, resolvedModel) {
    if (typeof projectDefault === 'function')
        return projectDefault(project, resolvedModel);
    return project?.[projectDefault];
}

function snapshotProjectDefaultField(field, data, resolvedModel, project, values) {
    if (!field.projectDefault || !isMissing(data[field.id])) return;
    const value = resolveProjectDefault(field.projectDefault, project, resolvedModel);
    if (!isMissing(value)) values[field.id] = structuredClone(value);
}

function snapshotComputedOption(field, data, resolvedModel, values) {
    if (!field.options || !resolvedModel) return;
    const current = isMissing(data[field.id]) ? getDefaultValue(field) : data[field.id];
    const choice = findChoice(field.options, current);
    if (!choice?.projectDefault || !choice.compute) return;
    const value = resolvedModel[field.id];
    if (value !== undefined) values[field.id] = structuredClone(value);
}

function snapshotMissingOptions(options, data, values) {
    for (const option of options) {
        if (Object.hasOwn(values, option.id) || Object.hasOwn(data, option.id)) continue;
        const value = getDefaultValue(option);
        if (value !== undefined) values[option.id] = structuredClone(value);
    }
}

function snapshotModelDefaults(data, resolvedModel, template, subcardKey, project) {
    const values = {};
    for (const field of templateFields(template, subcardKey)) {
        snapshotProjectDefaultField(field, data, resolvedModel, project, values);
        snapshotComputedOption(field, data, resolvedModel, values);
    }
    snapshotMissingOptions(templateOptions(template, subcardKey), data, values);
    return values;
}

function snapshotSubcards(faceData, resolvedFace, template, project) {
    const subcards = {};
    for (const subcardKey of Object.keys(template.subcards ?? {})) {
        const subcardData = faceData[subcardKey] ?? {};
        const resolvedSubcard = Object.hasOwn(faceData, subcardKey)
            ? resolvedFace[subcardKey]
            : null;
        const values = snapshotModelDefaults(
            subcardData, resolvedSubcard, template, subcardKey, project
        );
        if (Object.keys(values).length) subcards[subcardKey] = values;
    }
    return subcards;
}

function snapshotFaceDefaults(faceData, resolvedFace, project) {
    const template = resolveFaceTemplate(faceData, activeGame, project);
    if (!template) return null;
    const values = snapshotModelDefaults(faceData, resolvedFace, template, null, project);
    if (isMissing(faceData.template) || faceData.template === AUTO_TEMPLATE)
        values.template = template.id;
    const subcards = snapshotSubcards(faceData, resolvedFace, template, project);
    if (!Object.keys(values).length && !Object.keys(subcards).length) return null;
    return { values, subcards };
}

export function snapshotCardDefaults(card, project = window.activeProject) {
    const resolvedCard = card.resolveLazily();
    const snapshot = {};
    for (const faceKey of getFaceKeys(card)) {
        const faceSnapshot = snapshotFaceDefaults(
            card[faceKey], resolvedCard[faceKey], project
        );
        if (faceSnapshot) snapshot[faceKey] = faceSnapshot;
    }
    return snapshot;
}

function applyFaceSnapshot(faceData, faceSnapshot) {
    Object.assign(faceData, structuredClone(faceSnapshot.values ?? {}));
    for (const [subcardKey, subValues] of Object.entries(faceSnapshot.subcards ?? {})) {
        faceData[subcardKey] = {
            ...faceData[subcardKey],
            ...structuredClone(subValues)
        };
    }
}

export function applyCardDefaultSnapshot(card, snapshot) {
    if (!snapshot) return;
    for (const [faceKey, faceSnapshot] of Object.entries(snapshot)) {
        const faceData = card[faceKey];
        if (!faceData) continue;
        applyFaceSnapshot(faceData, faceSnapshot);
    }
}
