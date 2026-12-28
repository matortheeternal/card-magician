const rangeExpr = /(\d+\+|\d+-\d+)/;
const ptExpr = /(.+?\/.+?)/;
const contentExpr = /([\s\S]*?)/;
const greedyContentExpr = /([\s\S]*)/;

const getLevelExpr = (greedy = false) => {
    const content = greedy ? greedyContentExpr : contentExpr;
    return `LEVEL ${rangeExpr.source}\\s+${ptExpr.source}(?:\\s+${content.source})?`;
};

export const levelCardExpr = new RegExp(`^([\\s\\S]+?)(${getLevelExpr(true)})$`);
const levelExpr = new RegExp(`${getLevelExpr()}(?:(?=LEVEL)|$)`, 'g');

export function parseLevels(str) {
    const levels = [];
    for (const [, range, pt, content = ''] of str.matchAll(levelExpr))
        levels.push({ range, content, pt });
    return levels;
}

const forcedLevelHeaderExpr = /^(.+?)\s+(\S+)$/;
const forcedPtLineExpr = /^\S+\/\S+$/;

function nextNonEmptyIndex(lines, start) {
    for (let i = start; i < lines.length; i++)
        if (lines[i].trim().length) return i;
    return -1;
}

function findForcedLevelBands(lines) {
    const bands = [];
    for (let i = 1; i < lines.length; i++) {
        const header = lines[i].trim();
        if (!header) continue;
        const headerMatch = header.match(forcedLevelHeaderExpr);
        if (!headerMatch) continue;
        const ptIndex = nextNonEmptyIndex(lines, i + 1);
        if (ptIndex === -1) continue;
        const pt = lines[ptIndex].trim();
        if (!forcedPtLineExpr.test(pt)) continue;
        bands.push({
            headerIndex: i, ptIndex,
            label: headerMatch[1], range: headerMatch[2], pt
        });
        i = ptIndex;
    }
    return bands;
}

export function matchLevels(text = '') {
    return text.match(levelCardExpr);
}

export function matchForcedLevels(text = '') {
    const lines = text.split('\n');
    const bands = findForcedLevelBands(lines);
    if (!bands.length) return null;
    const startText = lines.slice(0, bands[0].headerIndex).join('\n').trim();
    if (!startText) return null;
    const levels = bands.map((band, index) => {
        const nextHeader = bands[index + 1]?.headerIndex ?? lines.length;
        const content = lines.slice(band.ptIndex + 1, nextHeader).join('\n').trim();
        return { label: band.label, range: band.range, pt: band.pt, content };
    });
    return { 0: text, startText, levels };
}

export const stationCardExpr = /^([\s\S]+?)(\d+\+ \| [\s\S]+)$/;
const stationExpr = /(\d+\+) \| ([\s\S]+?)(?:(?=\d+\+ \| )|$)/g;
const forcedStationBadgeExpr = /(?:\{[^{}]+\}|[^|\n]{1,3})/;
const forcedStationLineExpr = new RegExp(
    `^(${forcedStationBadgeExpr.source})\\s*\\|\\s*(.*)$`
);

export function parseStationLevels(str) {
    const levels = [];
    for (const [,range, content] of str.matchAll(stationExpr))
        levels.push({ range, content });
    return levels;
}

function findForcedStationBands(lines) {
    const bands = [];
    for (let i = 1; i < lines.length; i++) {
        const match = lines[i].trim().match(forcedStationLineExpr);
        if (!match) continue;
        const range = match[1].trim();
        if (!range) continue;
        bands.push({ index: i, range, firstLine: match[2] });
    }
    return bands;
}

export function matchStation(text = '') {
    return text.match(stationCardExpr);
}

export function matchForcedStation(text = '') {
    const lines = text.split('\n');
    const bands = findForcedStationBands(lines);
    if (!bands.length) return null;
    const startText = lines.slice(0, bands[0].index).join('\n').trim();
    if (!startText) return null;
    const levels = bands.map((band, index) => {
        const nextIndex = bands[index + 1]?.index ?? lines.length;
        const rest = lines.slice(band.index + 1, nextIndex);
        const body = band.firstLine ? [band.firstLine, ...rest] : rest;
        return { range: band.range, content: body.join('\n').trim() };
    });
    return { 0: text, startText, levels };
}

const mutateCardExpr = /^(mutate\b.*)(?:\n+([\s\S]*))?$/i;

export function matchMutate(text = '') {
    return text.match(mutateCardExpr);
}

const statBoxKeywordExpr = /^(?<keyword>[a-z][a-z' ]*?)/;
const forcedStatBoxKeywordExpr = /^(?<keyword>[^\n]+?)/;
const statBoxCostExpr = /(?:\s+(?<cost>(?:{[^{}]+})+))?/;
const statBoxPTExpr = /(?:\s*\u2014\s*|\s+-\s+)(?<pt>\S+\/\S+)/;
const forcedStatBoxPTExpr = /(?:\s*[\u2014-]\s*)(?<pt>\S+\/\S+)/;
const statBoxReminderExpr = /(?<reminder>.*)/;
const statBoxRulesExpr = /(?:\n+(?<rules>[\s\S]*))?$/;
const statBoxCardExpr = new RegExp([
    statBoxKeywordExpr, statBoxCostExpr, statBoxPTExpr,
    statBoxReminderExpr, statBoxRulesExpr
].map(expr => expr.source).join(''), 'i');
const forcedStatBoxCardExpr = new RegExp([
    forcedStatBoxKeywordExpr, statBoxCostExpr, forcedStatBoxPTExpr,
    statBoxReminderExpr, statBoxRulesExpr
].map(expr => expr.source).join(''), 'i');
const PROTOTYPE_KEYWORD = 'prototype';

export function matchStatBox(text = '') {
    return text.match(statBoxCardExpr);
}

export function matchForcedStatBox(text = '') {
    return text.match(forcedStatBoxCardExpr);
}

export function matchPrototype(text = '') {
    const match = matchStatBox(text);
    if (match?.groups.keyword.toLowerCase() !== PROTOTYPE_KEYWORD) return null;
    return match.groups.cost ? match : null;
}

export const listExpr = /^([-*\u2022] .+\n)*([-*\u2022] .+)/;
const listItemExpr = /^[-*\u2022] (.+)/gm;

export function parseList(str) {
    const items = [];
    for (const match of str.matchAll(listItemExpr))
        items.push(match[1]);
    return items;
}

export function matchChoices(text = '') {
    return text.match(listExpr);
}

const labelWordExpr = /[\p{L}\p{N}'’,!?-]+/u;
const labelWord = labelWordExpr.source;
export const abilityWordLabelSource = `\\p{L}${labelWord}?(?: ${labelWord}){0,7}`;
const abilityWordExpr = new RegExp(`^(${abilityWordLabelSource}) [—-] (.+)`, 'u');

export function matchAbilityWord(text = '', isKeyword = () => false) {
    const match = text.match(abilityWordExpr);
    if (!match || isKeyword(match[1])) return null;
    return match;
}

const FORCED_STRUCTURE_MATCHERS = {
    mutate: () => true,
    statBox: text => Boolean(matchStatBox(text) || matchForcedStatBox(text)),
    leveler: text => Boolean(matchLevels(text) || matchForcedLevels(text)),
    station: text => Boolean(matchStation(text) || matchForcedStation(text)),
};

export function computeAutoTextStructure(card) {
    if (card.mutateStyle === 'standard') return 'mutate';
    if (card.mutateStyle !== 'disabled' && (card.isMutate?.() || card.isPathbound?.()))
        return 'mutate';
    if (card.hasStatBox?.()) return 'statBox';
    if (card.hasLevels?.()) return 'leveler';
    if (card.isStation?.()) return 'station';
    return 'none';
}

export function resolveActiveTextStructure(card) {
    const mode = card?.textStructure ?? 'auto';
    if (mode === 'none') return 'none';
    if (mode === 'auto') return computeAutoTextStructure(card);
    const matches = FORCED_STRUCTURE_MATCHERS[mode];
    if (!matches) return 'none';
    return matches(card.rulesText ?? '') ? mode : 'none';
}
