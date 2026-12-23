import rulesRange from '../rulesRange.js';
import CardInspection from '../CardInspection.js';
import { TEMPLATING } from '../categories.js';

const L = localize('game-magic');
const DOUBLE_HYPHEN = /--/g;
const EM_DASH = '—';

function dashFinding(match) {
    const [expected] = match;
    return {
        message: L([
            'To insert an em dash (—), use the em dash button in the rules text'
            + ' toolbar or press Alt+Shift+Minus.'
        ]),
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
                'Finds two hyphens typed where an em dash (—) may be intended, such'
                + ' as after ability words, in modal choices, and in costs such as'
                + ' Ward—Pay 2 life. Em dashes are inserted with the em dash button'
                + ' in the rules text toolbar or Alt+Shift+Minus.'
            ])
        });
    }

    findingsFor(face) {
        return Array.from((face.rulesText ?? '').matchAll(DOUBLE_HYPHEN), dashFinding);
    }
}
