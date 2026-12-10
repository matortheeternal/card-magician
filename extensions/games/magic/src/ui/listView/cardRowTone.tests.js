import { ManaCost, symbolRegistry } from 'mana-scribe';
import cardRowTone from './cardRowTone.js';
import MagicColors from '../../domain/colors/MagicColors.js';

const orange = { id: 'O', name: 'Orange', color: '#e07b39' };
const customManaSymbols = { customColor: key => (key === 'o' ? orange : null) };
const colors = new MagicColors({ resolveAsset: path => path, customManaSymbols });
const tone = card => cardRowTone(card, colors);

function card(front) {
    return { front: { ...front, manaCost: ManaCost.parse(front.manaCost ?? '') } };
}

describe('card row tone', () => {
    it('names the single color of a card', () => {
        expect(tone(card({ manaCost: '{R}', superType: 'Instant' }))).toBe('red');
        expect(tone(card({ manaCost: '{1}{U}', superType: 'Instant' })))
            .toBe('blue');
    });

    it('treats several colors as multicolor', () => {
        expect(tone(card({ manaCost: '{R}{W}', superType: 'Instant' })))
            .toBe('multicolor');
    });

    it('combines the colors of split card halves', () => {
        const split = {
            front: {
                top: { manaCost: ManaCost.parse('{1}{U}'), superType: 'Instant',
                    rulesText: '' },
                bottom: { manaCost: ManaCost.parse('{1}{R}'), superType: 'Instant',
                    rulesText: '' }
            }
        };
        expect(tone(split)).toBe('multicolor');
    });

    it('distinguishes colorless lands, artifacts, and other cards', () => {
        expect(tone(card({ superType: 'Land', rulesText: '{T}: Add {C}.' })))
            .toBe('land');
        expect(tone(card({ manaCost: '{1}', superType: 'Artifact' })))
            .toBe('artifact');
        expect(tone(card({ manaCost: '{10}', superType: 'Creature' })))
            .toBe('colorless');
    });

    it('gives a custom color its own tone', () => {
        symbolRegistry.addColor({ id: 'O', name: 'Orange' });
        try {
            expect(tone(card({ manaCost: '{O}', superType: 'Instant' })))
                .toBe('custom-o');
        } finally {
            symbolRegistry.remove('O');
        }
    });
});
