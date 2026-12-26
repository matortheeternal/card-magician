import { convertRulesText } from '../../cardPropertyImporters.js';

const LEVELS = [
    { range: 'level_1', power: 'power_2', toughness: 'toughness_2', text: 'rule_text_2' },
    { range: 'level_2', power: 'power_3', toughness: 'toughness_3', text: 'rule_text_3' }
];

export const LEVELER_TEXT_KEYS = [
    'rule_text', ...LEVELS.flatMap(({ range, text }) => [range, text])
];

function levelStats(fields, { power, toughness }) {
    if (!fields[power] && !fields[toughness]) return '';
    return `${fields[power] ?? ''}/${fields[toughness] ?? ''}`;
}

function levelLines(fields, level) {
    const range = convertRulesText(fields[level.range]).trim();
    const text = convertRulesText(fields[level.text]).trim();
    if (!range) return [text];
    return [`LEVEL ${range}`, levelStats(fields, level), text];
}

export function levelerRulesText(fields) {
    const lines = [convertRulesText(fields.rule_text).trim()];
    for (const level of LEVELS) lines.push(...levelLines(fields, level));
    return lines.filter(Boolean).join('\n');
}
