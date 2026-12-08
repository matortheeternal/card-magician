import { buildCardFace } from '../cardBuilder.js';
import { compatibleOptionValue } from '../cardOptionValues.js';
import { initializeProjectOptionDefaults } from '../projectOptionDefaults.js';
import { applyTemplateFieldValues } from '../templateFieldValues.js';
import { resolveFaceTemplate } from '../../template/templateRegistry.js';

const WHITESPACE = /\s+/;

function sameValue(left, right) {
    return JSON.stringify(left) === JSON.stringify(right);
}

function patch(card, modelPath, values) {
    const model = modelPath.reduce((data, key) => data[key], card);
    const keys = Object.keys(values).filter(key => !sameValue(model[key], values[key]));
    if (!keys.length) return [];
    return [{
        card, modelPath,
        oldValues: Object.fromEntries(keys.map(key => [key, model[key]])),
        newValues: Object.fromEntries(keys.map(key => [key, values[key]]))
    }];
}

async function changeTemplate(card, face, key, edit, project) {
    if (face.template === edit.template) return [];
    const updated = { ...card, [key]: { ...face, template: edit.template } };
    applyTemplateFieldValues(updated, [key]);
    await initializeProjectOptionDefaults(updated, project, [key]);
    const subcards = resolveFaceTemplate(updated[key])?.subcards ?? {};
    const entries = Object.entries(updated[key])
        .filter(([id, value]) => value !== face[id]);
    return entries.flatMap(([id, value]) => {
        if (face[id] && Object.hasOwn(subcards, id))
            return patch(card, [key, id], value);
        return patch(card, [key], { [id]: value });
    });
}

function optionValue(model, edit) {
    const option = model.options.find(field =>
        field.id === edit.option.id && field.type === edit.option.type
        && !Object.hasOwn(field, 'override'));
    if (option) return compatibleOptionValue(option, edit.value);
}

function changeSubcardOption(card, key, subcard, edit) {
    const value = optionValue(subcard, edit);
    if (value === undefined) return [];
    const values = { [edit.option.id]: value };
    if (card[key][subcard.id]) return patch(card, [key, subcard.id], values);
    return patch(card, [key], { [subcard.id]: values });
}

async function changeOption(card, face, key, edit) {
    if (!resolveFaceTemplate(face)) return [];
    const model = await buildCardFace({ ...card, [key]: { ...face } }, key);
    try {
        const value = optionValue(model, edit);
        const changes = model.subcards.flatMap(subcard =>
            changeSubcardOption(card, key, subcard, edit));
        if (value === undefined) return changes;
        return [...changes, ...patch(card, [key], { [edit.option.id]: value })];
    } finally {
        model.dispose();
    }
}

function editText(card, path, field, replace) {
    const text = path.reduce((model, key) => model?.[key], card)?.[field];
    if (typeof text !== 'string') return [];
    return patch(card, path, { [field]: replace(text) });
}

function textModelPaths(key, face, game, project) {
    const subcards = resolveFaceTemplate(face, game, project)?.subcards ?? {};
    return [[key], ...Object.keys(subcards).map(id => [key, id])];
}

function replaceType(findText, replaceText) {
    const term = findText.split(WHITESPACE).map(RegExp.escape).join('\\s+');
    const pattern = new RegExp(`(^|\\s+)${term}(?=\\s|$)`, 'giu');
    return text => {
        const updated = text.replace(pattern, (_, prefix) => replaceText
            ? prefix + replaceText : '');
        return updated === text ? text : updated.trim();
    };
}

function replaceLiteral(findText, replaceText) {
    return text => text.replaceAll(findText, () => replaceText);
}

const TEXT_REPLACERS = new Map([
    ['name', replaceLiteral], ['superType', replaceType],
    ['subType', replaceType], ['rulesText', replaceLiteral]
]);

function findReplace(card, face, key, edit, project, game) {
    const { targetField, findText, replaceText } = edit;
    const replace = TEXT_REPLACERS.get(targetField)(findText, replaceText);
    const paths = textModelPaths(key, face, game, project);
    return paths.flatMap(path => editText(card, path, targetField, replace));
}

function tagPatch(card, values) {
    const populated = Object.entries(values).filter(([key, value]) =>
        Object.hasOwn(card, key) || value.length);
    return patch(card, [], Object.fromEntries(populated));
}

function addTag(card, { tag }, game) {
    if (!Array.isArray(card.tags) || card.tags.includes(tag)) return [];
    const values = game.editCardTags?.(card, [tag]) ?? { tags: [...card.tags, tag] };
    return tagPatch(card, values);
}

function removeTag(card, { tag }, game) {
    const existing = card.tags?.find(value => value.toLowerCase() === tag.toLowerCase());
    if (!existing) return [];
    const values = game.editCardTags?.(card, [], existing)
        ?? { tags: card.tags.filter(value => value !== existing) };
    return tagPatch(card, values);
}

function clearTags(card) {
    if (!Array.isArray(card.tags)) return [];
    const values = { tags: [] };
    for (const key of ['inheritedTags', 'excludedInheritedTags'])
        if (Object.hasOwn(card, key)) values[key] = [];
    return patch(card, [], values);
}

function clearNotes(card) {
    if (!card.notes) return [];
    return patch(card, [], { notes: '' });
}

const CARD_EDITS = new Map([
    ['addTag', addTag], ['removeTag', removeTag],
    ['clearTags', clearTags], ['clearNotes', clearNotes]
]);

const FACE_EDITS = new Map([
    ['template', changeTemplate], ['option', changeOption],
    ['findReplace', findReplace]
]);

async function planCard(card, edit, project, game) {
    const cardEdit = CARD_EDITS.get(edit.action);
    if (cardEdit) return cardEdit(card, edit, game);
    const planFace = FACE_EDITS.get(edit.action);
    const keys = edit.face === 'both' ? ['front', 'back'] : [edit.face];
    const changes = [];
    for (const key of keys) {
        if (!card[key]) continue;
        changes.push(...await planFace(card, card[key], key, edit, project, game));
    }
    return changes;
}

function applyDraftChange(draft, touched, { modelPath, newValues }) {
    let model = draft;
    let fields = touched;
    for (const part of modelPath) {
        model[part] = { ...model[part] };
        model = model[part];
        if (fields?.get(part) === true) {
            fields = null;
            continue;
        }
        if (!fields) continue;
        if (!fields.has(part)) fields.set(part, new Map());
        fields = fields.get(part);
    }
    Object.assign(model, newValues);
    for (const key of Object.keys(newValues)) fields?.set(key, true);
}

function finalChanges(card, draft, touched, path = []) {
    const values = {};
    const changes = [];
    for (const [key, field] of touched) {
        if (field === true) {
            values[key] = draft[key];
            continue;
        }
        changes.push(...finalChanges(card, draft[key], field, [...path, key]));
    }
    return [...patch(card, path, values), ...changes];
}

async function planEdits(card, edits, project, game) {
    const draft = { ...card };
    const touched = new Map();
    for (const edit of edits) {
        const changes = await planCard(draft, edit, project, game);
        for (const change of changes) applyDraftChange(draft, touched, change);
    }
    return finalChanges(card, draft, touched);
}

export default async function planBulkEdit(cards, edits, project, game) {
    const changes = [];
    for (const card of cards)
        changes.push(...await planEdits(card, edits, project, game));
    return changes;
}
