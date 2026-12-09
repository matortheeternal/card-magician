import rulesRange from '../rulesRange.js';
import CardInspection from '../CardInspection.js';
import { TEMPLATING } from '../categories.js';
import SubtypeVocabulary from './SubtypeVocabulary.js';

const L = localize('game-magic');
const LOWERCASE_WORD = /\b[a-z][a-z]+\b/g;

function capitalized(word) {
    return word.charAt(0).toUpperCase() + word.slice(1);
}

function subtypeFinding(match) {
    const [expected] = match;
    const replacement = capitalized(expected);
    return {
        message: L`Subtypes are capitalized: “${expected}” is written “${replacement}”.`,
        location: rulesRange({ start: match.index, end: match.index + expected.length }),
        resolution: {
            type: 'replace', label: L`Replace with “${replacement}”`,
            expected, replacement
        }
    };
}

export default class LowercaseSubtype extends CardInspection {
    constructor() {
        super({
            id: 'wording-lowercase-subtype',
            title: L`Lowercase subtypes`,
            category: TEMPLATING,
            description: L([
                'Subtypes such as Forest, Vehicle, or Insect are capitalized in rules'
                + ' text. Checks the subtypes used in this project and commonly'
                + ' referenced ones such as basic land types and Equipment.'
            ])
        });
    }

    projectContext(cards) {
        return SubtypeVocabulary.fromCards(cards);
    }

    inspectCard(card, project, vocabulary) {
        this.vocabulary = vocabulary ?? this.projectContext(project.cards ?? [card]);
        return super.inspect([card], project);
    }

    inspect(cards, project) {
        this.vocabulary = this.projectContext([...project.cards ?? [], ...cards]);
        return super.inspect(cards, project);
    }

    findingsFor(face) {
        const matches = (face.rulesText ?? '').matchAll(LOWERCASE_WORD);
        return Array.from(matches).filter(([word]) => this.vocabulary.isSubtype(word))
            .map(subtypeFinding);
    }
}
