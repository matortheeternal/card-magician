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

export function matchLevels(text = '') {
    return text.match(levelCardExpr);
}

export const stationCardExpr = /^([\s\S]+?)(\d+\+ \| [\s\S]+)$/;
const stationExpr = /(\d+\+) \| ([\s\S]+?)(?:(?=\d+\+ \| )|$)/g;

export function parseStationLevels(str) {
    const levels = [];
    for (const [,range, content] of str.matchAll(stationExpr))
        levels.push({ range, content });
    return levels;
}

export function matchStation(text = '') {
    return text.match(stationCardExpr);
}

const mutateCardExpr = /^(mutate\b.*)(?:\n+([\s\S]*))?$/i;

export function matchMutate(text = '') {
    return text.match(mutateCardExpr);
}

const statBoxKeywordExpr = /^(?<keyword>[a-z][a-z' ]*?)/;
const statBoxCostExpr = /(?:\s+(?<cost>(?:{[^{}]+})+))?/;
const statBoxPTExpr = /(?:\s*\u2014\s*|\s+-\s+)(?<pt>\S+\/\S+)/;
const statBoxReminderExpr = /(?<reminder>.*)/;
const statBoxRulesExpr = /(?:\n+(?<rules>[\s\S]*))?$/;
const statBoxCardExpr = new RegExp([
    statBoxKeywordExpr, statBoxCostExpr, statBoxPTExpr,
    statBoxReminderExpr, statBoxRulesExpr
].map(expr => expr.source).join(''), 'i');
const PROTOTYPE_KEYWORD = 'prototype';

export function matchStatBox(text = '') {
    return text.match(statBoxCardExpr);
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
