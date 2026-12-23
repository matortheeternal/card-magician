import rulesRange from '../rulesRange.js';
import CardInspection from '../CardInspection.js';
import { TEMPLATING } from '../categories.js';

const L = localize('game-magic');
const DOUBLE_HYPHEN = /--/g;
const EM_DASH = '—';

function dashFinding(match) {
    const [expected] = match;
    return {
        message: L`Rules text uses an em dash (—) rather than two hyphens.`,
        location: rulesRange({ start: match.index, end: match.index + expected.length }),
        resolution: {
            type: 'replace', label: L`Replace with “—”`,
            expected, replacement: EM_DASH
        }
    };
}

export default class DoubleHyphen extends CardInspection {
    constructor() {
        super({
            id: 'wording-double-hyphen',
            title: L`Double hyphens`,
            category: TEMPLATING,
            description: L([
                'Two hyphens are often typed in place of an em dash (—), which'
                + ' rules text uses after ability words, in modal choices, and in'
                + ' costs such as Ward—Pay 2 life.'
            ])
        });
    }

    findingsFor(face) {
        return Array.from((face.rulesText ?? '').matchAll(DOUBLE_HYPHEN), dashFinding);
    }
}
