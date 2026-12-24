import { artSearchQuery } from './artSearchQuery.js';

describe('Art search query', () => {
    it('quotes the name and searches each type', () => {
        expect(artSearchQuery({
            name: 'Bouldertoss Giant', superType: 'Creature', subType: 'Giant'
        })).toBe('"Bouldertoss Giant" t:creature t:giant');
    });

    it('leaves out supertypes', () => {
        expect(artSearchQuery({
            name: 'Karn', superType: 'Legendary Artifact Creature', subType: 'Golem'
        })).toBe('"Karn" t:artifact t:creature t:golem');
    });

    it('drops quotation marks that would end the name early', () => {
        expect(artSearchQuery({ name: '"Ach! Hans, Run!"', superType: 'Enchantment' }))
            .toBe('"Ach! Hans, Run!" t:enchantment');
    });

    it('searches with whatever the face has', () => {
        expect(artSearchQuery({ name: ' ', superType: 'Instant' })).toBe('t:instant');
        expect(artSearchQuery({ name: 'Opt' })).toBe('"Opt"');
        expect(artSearchQuery({})).toBe('');
    });
});
