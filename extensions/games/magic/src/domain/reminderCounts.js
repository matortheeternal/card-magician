import Oracle, { renderReminderTemplate } from 'oracle-of-pie';
import { getCardModels } from './cardModels.js';
import { isOracleCard } from './oracleCardEligibility.js';
import { mechanicReminders } from './projectMechanics.js';
import {
    matchReminderState,
    matchedOccurrences,
    sameReminder
} from './reminderOccurrences.js';

function faceMetadata(face) {
    const superType = face.superType ?? '';
    return {
        name: face.name ?? '',
        typeLine: face.subType ? `${superType} — ${face.subType}` : superType
    };
}

function oracleForMechanic(project, kind, definition) {
    const assistance = window.activeGame?.oracleAssistance;
    if (assistance && project) return assistance.oracleFor(project);
    return new Oracle({ definitions: { [kind]: [definition] } });
}

function addMatchedTemplates(matched, templates, current, context) {
    for (const template of templates) {
        const expected = renderReminderTemplate(template, context);
        if (expected !== null && sameReminder(current, expected))
            matched.add(template);
    }
}

function matchingTemplatesInParsed(parsed, oracle, kind, name, templates) {
    const wanted = name.toLowerCase();
    const matched = new Set();
    for (const match of matchedOccurrences(parsed)) {
        if (match.kind !== kind || match.name !== wanted) continue;
        const { range, context } = matchReminderState(parsed, match, oracle);
        if (range.current)
            addMatchedTemplates(matched, templates, range.current, context);
    }
    return matched;
}

function countCard(card, oracle, kind, name, templates, cardsByTemplate) {
    if (!isOracleCard(card)) return;
    const lowerName = name.toLowerCase();
    for (const face of getCardModels(card)) {
        const text = face.rulesText;
        if (!text || !text.includes('(') || !text.toLowerCase().includes(lowerName))
            continue;
        const parsed = oracle.parseFace({ ...faceMetadata(face), text });
        const matched = matchingTemplatesInParsed(parsed, oracle, kind, name, templates);
        for (const template of matched) cardsByTemplate.get(template).add(card);
    }
}

export function countMechanicReminders(project, kind, definition) {
    const templates = mechanicReminders(definition);
    const cardsByTemplate = new Map(templates.map(text => [text, new Set()]));
    if (!project?.cards?.length || !templates.length || !definition?.name)
        return Object.fromEntries(templates.map(text => [text, 0]));
    const oracle = oracleForMechanic(project, kind, definition);
    for (const card of project.cards)
        countCard(card, oracle, kind, definition.name, templates, cardsByTemplate);
    return Object.fromEntries(templates.map(text =>
        [text, cardsByTemplate.get(text).size]));
}
