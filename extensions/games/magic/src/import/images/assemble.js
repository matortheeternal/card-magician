// Exact port of assembly/assemble.py: turns read lines into answer-key fields.
import {
    byPosition, groupDistance, lastSagaChapter, minIndexBy, sagaText
} from './sagaAssemble.js';

const BREAK_EM = 1.15;
const SAME_ROW_EM = 0.5;
const GAP_EM = 0.15;
const STRAY_EM = 1.5;
const STRAY_GAP_EM = 0.6;
const SINGLE_LINE_REGIONS = new Set(['name', 'type']);

const APOSTROPHE_DOUBLE = /’'|'’/g;
const APOSTROPHE_SPACE = /(?<=[A-Za-z]) ’(?=(?:s|t|d|m|ll|re|ve)(?![\p{L}\p{N}_]))/gu;

const SUBPARTS = { 'magic/M15/Adventure': 'adventure' };
const SAGAS = new Set(['magic/M15/Saga', 'magic/M15/SagaCreature', 'mse/m15-saga']);
const CLASSES = new Set(['magic/M15/Class']);
const POST_TEXT_TEMPLATES = new Set(['magic/M15/SagaCreature']);
const CLASS_PRE_TEXT = '(Gain the next level as a sorcery to add its ability.)';

const FOLD_QUOTES = /[“”„‟″]/g;
const FOLD_APOSTROPHES = /[‘’‚′]/g;
const FOLD_DASHES = /[—–−]/g;
const FOLD_ELLIPSIS = /…/g;
const WHITESPACE_ALL = /\s+/g;
const FOLD = [
    [FOLD_QUOTES, '"'],
    [FOLD_APOSTROPHES, '\''],
    [FOLD_DASHES, '-'],
    [FOLD_ELLIPSIS, '...'],
    [WHITESPACE_ALL, ' ']
];
const FIELD_REGIONS = { name: 'name', cost: 'manaCost', type: 'typeLine' };

const ATTACHED_DASH_END = /\S[-—]$/;
const SPACE_HYPHEN_END = /\s-$/;
const NUMBER_OR_X_START = /^[\dX]/;
const EM_DASH_ATTACHED_START = /^—\S/;
const LEADING_HYPHEN = /^[-–]/;

function rowText(row) {
    const sorted = [...row].sort((a, b) => a.left - b.left);
    let text = '';
    let last = null;
    for (const line of sorted) {
        if (!line.text) continue;
        if (last !== null && line.left - last.right > GAP_EM * Math.min(line.em, last.em))
            text += ' ';
        text += line.text;
        last = line;
    }
    return text;
}

function rows(lines) {
    const grouped = [];
    for (const line of byPosition(lines)) {
        const last = grouped.at(-1);
        const sameRow = last
            && Math.abs(line.baseline - last[0].baseline)
                < SAME_ROW_EM * Math.min(line.em, last[0].em);
        if (sameRow) {
            last.push(line);
            continue;
        }
        grouped.push([line]);
    }
    return grouped.map(row => ({
        baseline: row[0].baseline,
        em: Math.max(...row.map(l => l.em)),
        left: Math.min(...row.map(l => l.left)),
        right: Math.max(...row.map(l => l.right)),
        text: rowText(row)
    }));
}

export function paragraphs(lines) {
    const groups = [];
    for (const row of rows(lines)) {
        const last = groups.at(-1)?.at(-1);
        const samePara = last
            && row.baseline - last.baseline < BREAK_EM * Math.min(row.em, last.em);
        if (samePara) {
            groups.at(-1).push(row);
            continue;
        }
        groups.push([row]);
    }
    return groups;
}

export function glue(before, after) {
    if (before.endsWith('(') || ATTACHED_DASH_END.test(before)) return '';
    if (SPACE_HYPHEN_END.test(before) && NUMBER_OR_X_START.test(after)) return '';
    if (EM_DASH_ATTACHED_START.test(after)) return '';
    return ' ';
}

function joinParagraph(paragraph) {
    let text = '';
    for (const row of paragraph) {
        if (!row.text) continue;
        text = text ? text + glue(text, row.text) + row.text : row.text;
    }
    return text;
}

function loyaltyCost(lines) {
    const sorted = [...lines].sort((a, b) => a.left - b.left);
    let text = sorted.map(l => l.text).join('').replace(WHITESPACE_ALL, '');
    text = text.replace(LEADING_HYPHEN, '−');
    return text.endsWith(':') ? text : `${text}:`;
}

function walkerText(rules, costs) {
    const groups = paragraphs(rules);
    const prefixes = new Array(groups.length).fill('');
    for (const badge of rows(costs)) {
        if (!groups.length) continue;
        const middle = badge.baseline - badge.em / 2;
        const best = minIndexBy(groups, group => groupDistance(middle, group));
        const sameRow = costs.filter(
            line => Math.abs(line.baseline - badge.baseline) < SAME_ROW_EM * line.em
        );
        prefixes[best] = `${loyaltyCost(sameRow)} `;
    }
    return groups.map((group, i) => prefixes[i] + joinParagraph(group)).join('\n');
}

function textOf(lines, template) {
    const rules = lines.filter(l => l.region === 'rules');
    const costs = lines.filter(l => l.region === 'loyaltyCost');
    const badges = lines.filter(l => l.region === 'chapter');
    if (costs.length) return walkerText(rules, costs);
    if (SAGAS.has(template) || badges.length)
        return sagaText(paragraphs(rules), badges, template, joinParagraph);
    return paragraphs(rules).map(joinParagraph).join('\n');
}

function flavorOf(lines) {
    const flavor = lines.filter(l => l.region === 'flavor');
    const result = [];
    for (const row of rows(flavor)) {
        const startsAttribution = row.text.startsWith('—') || row.text.startsWith('-');
        if (result.length && !startsAttribution) {
            result[result.length - 1] += ` ${row.text}`;
            continue;
        }
        result.push(row.text);
    }
    return result.join('\n') || null;
}

function splitNameCost(fields) {
    const name = fields.name || '';
    const start = name.indexOf('{');
    if (start < 0) return;
    const cost = name.slice(start).replace(WHITESPACE_ALL, '');
    fields.name = name.slice(0, start).trim() || null;
    fields.manaCost = fields.manaCost || cost;
}

function statsOf(lines, withStats) {
    if (!withStats) return { power: null, toughness: null, loyalty: null };
    const ptText = byPosition(lines.filter(l => l.region === 'pt'))
        .map(l => l.text).join(' ');
    const slash = ptText.indexOf('/');
    const rawPower = slash >= 0 ? ptText.slice(0, slash) : ptText;
    const rawToughness = slash >= 0 ? ptText.slice(slash + 1) : '';
    const loyalty = lines.filter(l => l.region === 'loyalty')
        .map(l => l.text).join(' ') || null;
    return {
        power: rawPower.trim() || null,
        toughness: rawToughness.trim() || null,
        loyalty
    };
}

function fieldsOf(lines, template, withStats = true) {
    const fields = {};
    for (const [region, field] of Object.entries(FIELD_REGIONS)) {
        const found = byPosition(lines.filter(l => l.region === region));
        const joiner = region === 'cost' ? '' : ' ';
        fields[field] = found.map(l => l.text).join(joiner) || null;
    }
    splitNameCost(fields);
    fields.rulesText = textOf(lines, template) || null;
    fields.flavorText = flavorOf(lines);
    return Object.assign(fields, statsOf(lines, withStats));
}

function splitParts(lines, template) {
    const part = SUBPARTS[template];
    const names = byPosition(lines.filter(l => l.region === 'name'));
    if (!part || names.length < 2) return { '': lines };
    const sub = names[1];
    const text = lines.filter(l => l.region === 'rules' || l.region === 'flavor');
    let mainLeft = Infinity;
    for (const line of text)
        if (line.left >= sub.right && line.left < mainLeft) mainLeft = line.left;

    const inPart = line => (
        line.region !== 'pt' && line.region !== 'loyalty'
        && line.left < mainLeft
        && line.baseline > sub.baseline - SAME_ROW_EM * sub.em
    );
    return {
        '': lines.filter(l => !inPart(l)),
        [part]: lines.filter(inPart)
    };
}

function fold(text) {
    let out = text;
    for (const [pattern, replacement] of FOLD)
        out = out.replace(pattern, replacement);
    return out.trim();
}

function standardPreText(lines, template) {
    if (SAGAS.has(template)) {
        const count = paragraphs(lines.filter(l => l.region === 'rules')).length;
        const last = lastSagaChapter(lines, count);
        return '(As this Saga enters and after your draw step, '
            + `add a lore counter. Sacrifice after ${last}.)`;
    }
    if (CLASSES.has(template)) return CLASS_PRE_TEXT;
    return null;
}

function preText(pre, lines, template) {
    const standard = standardPreText(lines, template);
    if (!standard) return null;
    const text = paragraphs(pre).map(joinParagraph).join('\n');
    return !text || fold(text) === fold(standard) ? null : text;
}

function postTextSplit(lines, template) {
    const types = lines.filter(l => l.region === 'type').map(l => l.baseline);
    if (!POST_TEXT_TEMPLATES.has(template) || !types.length) return [[], lines];
    const below = Math.max(...types);
    const isPost = l => l.region === 'rules' && l.baseline > below;
    return [lines.filter(isPost), lines.filter(l => !isPost(l))];
}

function mend(text) {
    return text.replace(APOSTROPHE_DOUBLE, '’').replace(APOSTROPHE_SPACE, '’');
}

function isStray(line, lines) {
    if (!SINGLE_LINE_REGIONS.has(line.region)
        || line.right - line.left >= STRAY_EM * line.em)
        return false;
    const row = lines.filter(other => (
        other !== line
        && other.region === line.region
        && Math.abs(other.baseline - line.baseline)
            < SAME_ROW_EM * Math.min(other.em, line.em)
    ));
    if (!row.some(other => other.right - other.left >= STRAY_EM * other.em))
        return false;
    let gap = Infinity;
    for (const other of row) {
        const d = Math.max(other.left - line.right, line.left - other.right);
        if (d < gap) gap = d;
    }
    return gap > STRAY_GAP_EM * line.em;
}

export function assemble(rawLines, template) {
    const mended = rawLines
        .filter(line => line.text !== null && line.text !== undefined)
        .map(line => ({ ...line, text: mend(line.text) }));
    const cleaned = mended.filter(line => !isStray(line, mended));
    const pre = cleaned.filter(l => l.region === 'pre');
    const rest = cleaned.filter(l => l.region !== 'pre');
    const [post, body] = postTextSplit(rest, template);
    const parts = splitParts(body, template);
    const mainLines = parts[''];
    delete parts[''];

    const fields = fieldsOf(mainLines, template);
    fields.preText = preText(pre, body, template);
    fields.postText = paragraphs(post).map(joinParagraph).join('\n') || null;
    const result = { fields };

    const partKeys = Object.keys(parts);
    if (partKeys.length) {
        result.parts = {};
        for (const key of partKeys)
            result.parts[key] = fieldsOf(parts[key], template, false);
    }
    return result;
}
