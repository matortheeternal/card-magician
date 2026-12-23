import { faceFromArtTags } from './faceFromArtTags.js';

function face(...tags) {
    return faceFromArtTags(tags, cost => `parsed ${cost}`);
}

describe('Card faces from art tags', () => {
    it('makes nothing from tags without card meaning', () => {
        expect(face()).toEqual({});
        expect(face('spell', 'forest')).toEqual({});
    });

    it('costs one symbol per color in color order', () => {
        expect(face('green', 'red', 'spell')).toEqual({ manaCost: 'parsed {R}{G}' });
        expect(face('white', 'creature')).toEqual({
            superType: 'Creature', manaCost: 'parsed {W}'
        });
    });

    it('orders card types and adds Artifact for equipment and vehicles', () => {
        expect(face('creature', 'artifact').superType).toBe('Artifact Creature');
        expect(face('vehicle')).toEqual({ superType: 'Artifact', subType: 'Vehicle' });
        expect(face('artifact', 'equipment').superType).toBe('Artifact');
        expect(face('planeswalker').superType).toBe('Planeswalker');
        expect(face('battle').superType).toBe('Battle');
    });

    it('selects the rarity', () => {
        expect(face('mythic').rarity).toBe('mythic');
        expect(face('uncommon').rarity).toBe('uncommon');
    });

    it('gives lands a mana ability for their colors instead of a cost', () => {
        expect(face('land')).toEqual({ superType: 'Land', rulesText: '{T}: Add {C}.' });
        expect(face('land', 'green').rulesText).toBe('{T}: Add {G}.');
        expect(face('land', 'blue', 'white').rulesText).toBe('{T}: Add {W} or {U}.');
        expect(face('land', 'green', 'red', 'black').rulesText)
            .toBe('{T}: Add {B}, {R}, or {G}.');
        expect(face('land', 'white', 'blue', 'black', 'red', 'green').rulesText)
            .toBe('{T}: Add one mana of any color.');
        expect(face('land', 'red').manaCost).toBeUndefined();
    });
});
