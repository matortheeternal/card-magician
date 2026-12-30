import { wrapStockAbilityWordEmphasis } from '../../domain/abilityWordEmphasis.js';

const FACE_SYMBOLS = {
    day: 'day',
    night: 'night',
    modal_front: 'modal_front/autodetect',
    modal_back: 'modal_back/autodetect',
    battle: 'battle',
    back_triangle: 'back_triangle'
};
const RARITIES = new Set(['common', 'uncommon', 'rare', 'mythic', 'special']);
const TOKEN_TEMPLATES = new Set([
    'magic/Classic/Token', 'magic/Eighth/Token', 'magic/M15/Token', 'magic/M20/Token'
]);
const HALVES_TEMPLATES = new Set([
    'magic/Classic/Split', 'magic/Eighth/Split', 'magic/M15/Split',
    'magic/M15/Aftermath', 'magic/M15/Room', 'magic/M15/Flip', 'magic/Eighth/Flip'
]);
const TALL_WALKER_TEMPLATES = new Set(['magic/M15/Walker', 'magic/Eighth/Walker']);
const DEFAULT_TEMPLATE = 'magic/M15/Main';
const PART_TEXT_KEYS = [
    'name', 'rulesText', 'flavorText', 'power', 'toughness', 'loyalty', 'defense'
];
const FACE_TEXT_KEYS = ['preText', 'postText', 'illustrator'];
const TALL_WALKER_ABILITIES = 5;
const TALL_WALKER_PARAGRAPHS = 6;
const LOYALTY_ABILITY = /^[+−-]?(?:\d+|X): /;
const TYPE_LINE_SPLIT = /\s+[—–]\s+/;

function present(value) {
    return value !== null && value !== undefined && value !== '';
}

function copyText(target, fields, keys) {
    for (const key of keys)
        if (present(fields[key])) target[key] = String(fields[key]);
}

export function splitTypeLine(typeLine) {
    if (!typeLine?.trim()) return {};
    const match = TYPE_LINE_SPLIT.exec(typeLine);
    if (!match) return { superType: typeLine.trim() };
    const superType = typeLine.slice(0, match.index).trim();
    const subType = typeLine.slice(match.index + match[0].length).trim();
    const parts = Object.entries({ superType, subType });
    return Object.fromEntries(parts.filter(([, value]) => value));
}

function mapPart(fields, parseManaCost) {
    if (!fields) return {};
    const part = splitTypeLine(fields.typeLine);
    if (present(fields.manaCost)) part.manaCost = parseManaCost(String(fields.manaCost));
    copyText(part, fields, PART_TEXT_KEYS);
    if (part.rulesText) part.rulesText = wrapStockAbilityWordEmphasis(part.rulesText);
    if (part.power || part.toughness) part.showPT = true;
    return part;
}

function isTallWalker(rulesText) {
    const paragraphs = (rulesText ?? '').split('\n').filter(line => line.trim());
    const abilities = paragraphs.filter(line => LOYALTY_ABILITY.test(line)).length;
    if (abilities >= TALL_WALKER_ABILITIES) return true;
    return paragraphs.length >= TALL_WALKER_PARAGRAPHS;
}

function colorOverrideOf(record) {
    const indicator = record.fields?.colorIndicator;
    if (indicator?.length) return indicator.map(color => String(color).toLowerCase());
    if (!record.frameColor || present(record.fields?.manaCost)) return null;
    return [...record.frameColor];
}

function applyColors(face, record, normalizeColors) {
    const colorOverride = colorOverrideOf(record);
    if (!colorOverride) return;
    face.colorOverride = colorOverride;
    normalizeColors(face);
}

function applyRarity(face, record) {
    const { rarity } = record.fields ?? {};
    if (TOKEN_TEMPLATES.has(face.template) || !RARITIES.has(rarity)) return;
    face.rarity = rarity;
}

function applyFrameOptions(face, record) {
    const faceSymbol = FACE_SYMBOLS[record.faceSymbol];
    if (faceSymbol) face.faceSymbol = faceSymbol;
    if (record.meldStyle) face.meldStyle = record.meldStyle;
    if (TALL_WALKER_TEMPLATES.has(face.template) && isTallWalker(face.rulesText))
        face.otherFrameOptions = { tall: true };
}

function applyParts(face, record, parseManaCost) {
    const parts = record.parts ?? {};
    if (parts.adventure) face.adventure = mapPart(parts.adventure, parseManaCost);
    if (!HALVES_TEMPLATES.has(face.template)) return;
    face.top = mapPart(parts.top, parseManaCost);
    face.bottom = mapPart(parts.bottom, parseManaCost);
}

export function mapCardImageFace(record, { parseManaCost, normalizeColors }) {
    const fields = record.fields ?? {};
    const face = { template: record.template || DEFAULT_TEMPLATE };
    Object.assign(face, mapPart(fields, parseManaCost));
    copyText(face, fields, FACE_TEXT_KEYS);
    applyColors(face, record, normalizeColors);
    applyRarity(face, record);
    applyFrameOptions(face, record);
    applyParts(face, record, parseManaCost);
    return face;
}
