import rulesRange from '../rulesRange.js';
import CardInspection from '../CardInspection.js';
import { TEMPLATING } from '../categories.js';
import { abilityWordLabelSource } from '../../cardTraits/textStructures.js';

const L = localize('game-magic');
const LINE_PREFIX_PATTERN = /^((?:[-*\u2022] |\d+(?:[-\u2013\u2014]\d+|\+)? \| ))(.*)$/;
const SPACED_EM_DASH_LINE = new RegExp(
    `^(${abilityWordLabelSource})([ \\t]+—[ \\t]+)(.+)`, 'u'
);

function splitPrefix(line) {
    const match = line.match(LINE_PREFIX_PATTERN);
    if (!match) return { prefix: '', body: line };
    return { prefix: match[1], body: match[2] };
}

function keywordDashFinding(line, offset, project) {
    const { prefix, body } = splitPrefix(line);
    const match = body.match(SPACED_EM_DASH_LINE);
    if (!match) return null;
    const [, label, separator] = match;
    if (!activeGame.oracleAssistance.isKeywordCostLabel(label, project)) return null;
    const start = offset + prefix.length + label.length;
    const end = start + separator.length;
    return {
        message: L`Keyword costs use an em dash without spaces after “${label}”.`,
        location: rulesRange({ start, end }),
        resolution: {
            type: 'replace',
            label: L`Remove spaces around “—”`,
            expected: separator,
            replacement: '—'
        }
    };
}

export default class SpacedKeywordDash extends CardInspection {
    constructor() {
        super({
            id: 'wording-spaced-keyword-dash',
            title: L`Spaced em dash in keyword cost`,
            category: TEMPLATING,
            description: L([
                'Finds spaces around an em dash after a keyword cost such as'
                + ' Ward—Pay 2 life or Equip—Discard a card. Keyword costs use an'
                + ' unspaced em dash, unlike ability words.'
            ])
        });
    }

    findingsFor(face, card, project) {
        const text = face.rulesText ?? '';
        if (!text.includes('—')) return [];
        const findings = [];
        let offset = 0;
        for (const line of text.split('\n')) {
            const finding = keywordDashFinding(line, offset, project);
            if (finding) findings.push(finding);
            offset += line.length + 1;
        }
        return findings;
    }
}
