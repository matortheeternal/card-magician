import rulesRange from '../rulesRange.js';
import CardInspection from '../CardInspection.js';
import { TEMPLATING } from '../categories.js';
import { findUnitalicizedAbilityWord } from '../../abilityWordEmphasis.js';

const L = localize('game-magic');

function abilityWordFinding(line, offset, predicates) {
    const match = findUnitalicizedAbilityWord(line, predicates);
    if (!match) return null;
    const start = offset + match.labelStart;
    const end = offset + match.labelEnd;
    const replacement = `_${match.label}_`;
    return {
        message: L([
            '“', '” looks like an ability or flavor word. Wrap it in underscores to'
            + ' italicize it, or add it as an ability word in Custom Mechanics.'
        ], match.label),
        location: rulesRange({ start, end }),
        resolution: {
            type: 'replace',
            label: L`Italicize “${match.label}”`,
            expected: match.label,
            replacement
        }
    };
}

export default class UnitalicizedAbilityWord extends CardInspection {
    constructor() {
        super({
            id: 'wording-unitalicized-ability-word',
            title: L`Unitalicized ability word`,
            category: TEMPLATING,
            description: L([
                'Finds lines that start with an unitalicized label followed by a dash'
                + ' and are not recognized as a keyword or configured ability word.'
                + ' Wrap one-off flavor words in _underscores_, or register recurring'
                + ' mechanics in Project Settings → Custom Mechanics.'
            ])
        });
    }

    findingsFor(face, card, project) {
        const text = face.rulesText ?? '';
        if (!text) return [];
        const assistance = activeGame.oracleAssistance;
        const predicates = {
            isAbilityWord: label => assistance.isAbilityWord(label, project),
            isUprightLabel: label => assistance.isUprightLabel(label, project)
        };
        const findings = [];
        let offset = 0;
        for (const line of text.split('\n')) {
            const finding = abilityWordFinding(line, offset, predicates);
            if (finding) findings.push(finding);
            offset += line.length + 1;
        }
        return findings;
    }
}
