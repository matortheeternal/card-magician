import { ManaCost } from 'mana-scribe';
import { useGame } from '../../../../../../src/shared/testing/gameFixture.js';
import { matchMagicSkeletonSlots } from './matchMagicSkeletonSlots.js';
import { buildMagicSkeletonData } from './generateMagicSkeleton.js';

describe('Magic set skeleton', () => {
    useGame('magic');

    function makeCard(options = {}) {
        const {
            name = '',
            manaCost = '',
            rarity = 'common',
            superType = 'Creature'
        } = options;
        const front = { name, rarity, superType };
        if (manaCost) front.manaCost = ManaCost.parse(manaCost);
        return new activeGame.Card({ front });
    }

    function names(cards) {
        return cards.map(card => card.front.name);
    }

    describe('matchMagicSkeletonSlots', () => {
        it('matches by color and rarity and prefers closest CMC', () => {
            const slots = [
                makeCard({ name: 'CW01', manaCost: '{W}', rarity: 'common' }),
                makeCard({ name: 'CW02', manaCost: '{2}{W}', rarity: 'common' }),
                makeCard({ name: 'CW03', manaCost: '{4}{W}', rarity: 'common' }),
                makeCard({ name: 'UW01', manaCost: '{2}{W}', rarity: 'uncommon' })
            ];
            const cards = [makeCard({
                name: 'Midrange Knight', manaCost: '{2}{W}', rarity: 'common'
            })];
            const unmatched = matchMagicSkeletonSlots(cards, slots);
            expect(names(unmatched)).toEqual(['CW01', 'CW03', 'UW01']);
        });

        it('prefers exact multicolor pair, then falls back to multicolor', () => {
            const slots = [
                makeCard({ name: 'UZ01', manaCost: '{W}{U}', rarity: 'uncommon' }),
                makeCard({ name: 'UZ02', manaCost: '{B}{R}', rarity: 'uncommon' })
            ];
            const rakdos = [makeCard({
                name: 'Rakdos Signpost', manaCost: '{B}{R}', rarity: 'uncommon'
            })];
            expect(names(matchMagicSkeletonSlots(rakdos, slots))).toEqual(['UZ01']);

            const simic = [makeCard({
                name: 'Simic Signpost', manaCost: '{G}{U}', rarity: 'uncommon'
            })];
            expect(names(matchMagicSkeletonSlots(simic, slots))).toEqual(['UZ02']);
        });

        it('separates lands, colorless artifacts, and colorless cards', () => {
            const slots = [
                makeCard({ name: 'CA01', manaCost: '{2}', superType: 'Artifact' }),
                makeCard({ name: 'CL01', superType: 'Land' }),
                makeCard({ name: 'CC01', manaCost: '{3}', superType: 'Creature' })
            ];
            const cards = [makeCard({ name: 'Evolving Wilds', superType: 'Land' })];
            const unmatched = matchMagicSkeletonSlots(cards, slots);
            expect(names(unmatched)).toEqual(['CA01', 'CC01']);
        });

        it('prefers matching creature vs noncreature before CMC difference', () => {
            const slots = [
                makeCard({ name: 'CW01', manaCost: '{1}{W}', superType: 'Creature' }),
                makeCard({ name: 'CW02', manaCost: '{2}{W}', superType: 'Instant' })
            ];
            const cards = [makeCard({
                name: 'Combat Trick', manaCost: '{1}{W}', superType: 'Instant'
            })];
            expect(names(matchMagicSkeletonSlots(cards, slots))).toEqual(['CW01']);
        });
    });

    describe('buildMagicSkeletonData', () => {
        it('strips card-specific fields and assigns card-code names', () => {
            const data = buildMagicSkeletonData({ code: 'tst', name: 'Test Set' }, [
                {
                    front: {
                        name: 'Savannah Lions',
                        manaCost: '{W}',
                        rarity: 'common',
                        superType: 'Creature',
                        subType: 'Cat',
                        rulesText: 'Vigilance',
                        power: '2',
                        toughness: '1'
                    }
                },
                {
                    front: {
                        name: 'Pacifism',
                        manaCost: '{1}{W}',
                        rarity: 'common',
                        superType: 'Enchantment',
                        subType: 'Aura',
                        rulesText: 'Enchant creature'
                    }
                }
            ]);
            expect(data.name).toBe('Test Set');
            expect(data.cards.length).toBe(2);
            expect(data.cards[0].front.name).toBe('CW01');
            expect(data.cards[0].front.superType).toBe('Creature');
            expect(data.cards[0].front.subType).toBeUndefined();
            expect(data.cards[0].front.rulesText).toBeUndefined();
            expect(data.cards[0].front.power).toBeUndefined();
            expect(data.cards[1].front.name).toBe('CW02');
            expect(data.cards[1].front.superType).toBe('Enchantment');
        });
    });
});
