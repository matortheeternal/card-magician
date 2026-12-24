const TAP_MANA_ABILITY_PATTERN = /^\{T\}:\s*Add\b.*/i;
const ACTIVATED_MANA_ABILITY_PATTERN = /^[^(\n]*:\s*Add\b.*/i;
const TRAILING_REMINDER_PATTERN = /\s*\([^()]*\)\s*$/;
const WHITESPACE_PATTERN = /\s+/;
const SYMBOL_TOKEN_PATTERN = /\{[^}]+\}/g;
const MAX_FLAG_ABILITY_LENGTH = 26;
const MODAL_FACE_SYMBOL_PREFIXES = ['modal_front', 'modal_back'];
const TRANSFORM_FACE_SYMBOL_PREFIXES = ['sparker'];
const TRANSFORM_FACE_SYMBOLS = new Set([
    'front_triangle', 'back_triangle',
    'day', 'night',
    'moon', 'eldrazi',
    'compass', 'land',
    'closed_fan', 'open_fan',
    'meld', 'specialized', 'aetherprint'
]);

export function getOtherFace(card) {
    if (card?.id === 'front') return card.parent?.()?.back ?? null;
    if (card?.id === 'back') return card.parent?.()?.front ?? null;
    return null;
}

export function flagColorFace(card) {
    if (!card.activeFrame?.()?.flagShowsOtherFaceColor) return card;
    const otherFace = getOtherFace(card);
    return otherFace?.getCardColorKey ? otherFace : card;
}

export function getFaceSymbolFamily(faceSymbol) {
    if (!faceSymbol || typeof faceSymbol !== 'string') return null;
    const prefix = faceSymbol.split('/')[0];
    if (MODAL_FACE_SYMBOL_PREFIXES.includes(prefix)) return 'modal';
    if (TRANSFORM_FACE_SYMBOL_PREFIXES.includes(prefix)
        || TRANSFORM_FACE_SYMBOLS.has(faceSymbol)) return 'transform';
    return null;
}

export function shouldShowFlag(card) {
    const isFront = card?.isFrontDFC?.();
    const isBack = card?.isBackDFC?.();
    if (!isFront && !isBack) return false;

    const otherFace = getOtherFace(card);
    const family = getFaceSymbolFamily(card.faceSymbol)
        ?? getFaceSymbolFamily(otherFace?.faceSymbol);
    if (family === 'modal') return true;
    if (family === 'transform') return false;

    const frontFace = isFront ? card : card.parent?.()?.front;
    return !frontFace?.isTransform?.();
}

export function computeFlagLeft(otherFace) {
    if (!otherFace) return '';
    if (otherFace.isLand?.()) return otherFace.getPrimaryType?.() || 'Land';
    const subType = (otherFace.subType ?? '').trim();
    if (subType) {
        const subtypes = subType.split(WHITESPACE_PATTERN);
        return subtypes[subtypes.length - 1];
    }
    return otherFace.getPrimaryType?.() || (otherFace.superType ?? '').trim();
}

function formatManaCost(otherFace) {
    const raw = otherFace.manaCost;
    if (!raw) return '';
    const ManaCost = globalThis.activeGame?.ManaScribe?.ManaCost;
    const manaCost = typeof raw === 'string' ? ManaCost?.parse(raw) : raw;
    if (!manaCost) return '';
    const symbols = otherFace.symbolOrder === 'custom'
        ? manaCost.symbols
        : manaCost.orderedSymbols;
    if (!symbols?.length) return '';
    return symbols.map(symbol => symbol.toString(true)).join('');
}

function formatManaList(symbols) {
    if (symbols.length === 1) return symbols[0];
    if (symbols.length === 2) return `${symbols[0]} or ${symbols[1]}`;
    return `${symbols.slice(0, -1).join(', ')}, or ${symbols[symbols.length - 1]}`;
}

function truncateAbility(text) {
    const visibleLength = text.replace(SYMBOL_TOKEN_PATTERN, 'XX').length;
    if (visibleLength <= MAX_FLAG_ABILITY_LENGTH) return text;
    let out = '';
    let len = 0;
    for (const token of text.split(WHITESPACE_PATTERN)) {
        const tokenLen = token.replace(SYMBOL_TOKEN_PATTERN, 'XX').length;
        const sep = out ? 1 : 0;
        if (out && len + sep + tokenLen > MAX_FLAG_ABILITY_LENGTH - 1) break;
        out += (sep ? ' ' : '') + token;
        len += sep + tokenLen;
    }
    return `${out}…`;
}

function extractLandManaAbility(otherFace) {
    const lines = (otherFace.rulesText ?? '')
        .split('\n')
        .map(line => line.trim())
        .filter(Boolean);
    const match = lines.find(line => TAP_MANA_ABILITY_PATTERN.test(line))
        ?? lines.find(line => ACTIVATED_MANA_ABILITY_PATTERN.test(line));
    if (match) {
        const cleaned = match.replace(TRAILING_REMINDER_PATTERN, '').trim();
        return truncateAbility(cleaned);
    }

    const implicit = otherFace.getImplicitLandSymbols?.() ?? [];
    const symbols = implicit
        .flatMap(entry => entry.colors ?? [])
        .map(color => `{${color.toUpperCase()}}`);
    if (symbols.length) return `{T}: Add ${formatManaList(symbols)}.`;
    return '';
}

export function computeFlagRight(otherFace) {
    if (!otherFace) return '';
    const manaCost = formatManaCost(otherFace);
    if (manaCost) return manaCost;
    if (otherFace.isLand?.()) return extractLandManaAbility(otherFace);
    return '';
}

export function resolveFlagLeft(card) {
    return card.flagLeft || computeFlagLeft(getOtherFace(card));
}

export function resolveFlagRight(card) {
    return card.flagRight || computeFlagRight(getOtherFace(card));
}
