const rangeExpr = /(\d+\+|\d+-\d+)/;
const ptExpr = /(.+?\/.+?)/;
const contentExpr = /([\s\S]*?)/;
const greedyContentExpr = /([\s\S]*)/;

const getLevelExpr = (greedy = false) => {
    const levelParts = [
        rangeExpr,
        ptExpr,
        greedy ? greedyContentExpr : contentExpr
    ];
    const combinedSources = levelParts.map(p => p.source).join('\\s+');
    return `LEVEL ${combinedSources}`;
};

export const levelCardExpr = new RegExp(`^([\\s\\S]+?)(${getLevelExpr(true)})`);
const levelExpr = new RegExp(`${getLevelExpr()}(?:(?=LEVEL)|$)`, 'g');

export function parseLevels(str) {
    const levels = [];
    for (const [,range, pt, content] of str.matchAll(levelExpr))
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

const prototypeCostExpr = /^prototype\s+(?<cost>(?:{[^{}]+})+)/;
const prototypePTExpr = /\s*[\u2014-]\s*(?<pt>\S+\/\S+)/;
const prototypeReminderExpr = /(?<reminder>.*)/;
const prototypeRulesExpr = /(?:\n+(?<rules>[\s\S]*))?$/;
const prototypeCardExpr = new RegExp([
    prototypeCostExpr, prototypePTExpr, prototypeReminderExpr, prototypeRulesExpr
].map(expr => expr.source).join(''), 'i');

export function matchPrototype(text = '') {
    return text.match(prototypeCardExpr);
}

export const listExpr = /^([-*\u2022] .+\n)*([-*] .+)/;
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
