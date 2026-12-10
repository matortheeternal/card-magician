import { ManaCost, symbolRegistry } from 'mana-scribe';
import cardRowTone from './cardRowTone.js';

function card(front) {
    return { front: { ...front, manaCost: ManaCost.parse(front.manaCost ?? '') } };
}

describe('card row tone', () => {
    it('names the single color of a card', () => {
        expect(cardRowTone(card({ manaCost: '{R}', superType: 'Instant' }))).toBe('red');
        expect(cardRowTone(card({ manaCost: '{1}{U}', superType: 'Instant' })))
            .toBe('blue');
    });

    it('treats several colors as multicolor', () => {
        expect(cardRowTone(card({ manaCost: '{R}{W}', superType: 'Instant' })))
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
        expect(cardRowTone(split)).toBe('multicolor');
    });

    it('distinguishes colorless lands, artifacts, and other cards', () => {
        expect(cardRowTone(card({ superType: 'Land', rulesText: '{T}: Add {C}.' })))
            .toBe('land');
        expect(cardRowTone(card({ manaCost: '{1}', superType: 'Artifact' })))
            .toBe('artifact');
        expect(cardRowTone(card({ manaCost: '{10}', superType: 'Creature' })))
            .toBe('colorless');
    });

    it('gives a custom color its own tone', () => {
        symbolRegistry.addColor({ id: 'O', name: 'Orange' });
        try {
            expect(cardRowTone(card({ manaCost: '{O}', superType: 'Instant' })))
                .toBe('custom-o');
        } finally {
            symbolRegistry.remove('O');
        }
    });
});
