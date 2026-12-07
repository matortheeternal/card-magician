import { useGame } from '../../../../../src/shared/testing/gameFixture.js';
import { CARD_INSPECTIONS } from './inspections/cardInspections.js';
import { mechanicTier, shouldRecommendReminder } from './reminderPolicy.js';

function inspectionById(id) {
    return CARD_INSPECTIONS.find(inspection => inspection.id === id);
}

function creatureCard(rulesText, rarity = 'common') {
    const front = {
        name: 'Bear',
        superType: 'Creature',
        power: '2',
        toughness: '2',
        rarity,
        rulesText
    };
    const card = { front };
    front.parent = () => card;
    return card;
}

describe('reminderPolicy', () => {
    useGame('magic');

    it('classifies keywords into custom, set, deciduous, and evergreen tiers', () => {
        expect(mechanicTier('Flying')).toBe('evergreen');
        expect(mechanicTier('Ward')).toBe('deciduous');
        expect(mechanicTier('Islandcycling')).toBe('deciduous');
        expect(mechanicTier('Swampwalk')).toBe('deciduous');
        expect(mechanicTier('Madness')).toBe('set');
        expect(mechanicTier('Flying', true)).toBe('custom');
    });

    it('evaluates rarity-aware reminder policies', () => {
        const project = {
            commonReminderPolicy: 'set',
            rareReminderPolicy: 'custom',
            customKeywords: [{ name: 'Grind' }]
        };
        expect(shouldRecommendReminder('Madness', { rarity: 'common', project }))
            .toBeTrue();
        expect(shouldRecommendReminder('Prowess', { rarity: 'common', project }))
            .toBeFalse();
        expect(shouldRecommendReminder('Madness', { rarity: 'rare', project }))
            .toBeFalse();
        expect(shouldRecommendReminder('Grind', { rarity: 'mythic', project }))
            .toBeTrue();
    });

    it('drives missing and unneeded reminder text inspections', () => {
        const missing = inspectionById('missing-reminder-text');
        const unneeded = inspectionById('unneeded-reminder-text');
        const beginner = {
            commonReminderPolicy: 'all',
            rareReminderPolicy: 'nonEvergreen'
        };
        const flying = creatureCard('Flying');
        const explained = creatureCard(
            'Flying (This creature can\'t be blocked except by '
            + 'creatures with flying or reach.)'
        );
        expect(missing.inspect([flying], beginner).length).toBe(1);
        expect(unneeded.inspect([explained], beginner)).toEqual([]);

        const setOnly = { commonReminderPolicy: 'set' };
        expect(missing.inspect([creatureCard('Prowess')], setOnly)).toEqual([]);
        expect(missing.inspect([creatureCard('Madness {B}')], setOnly).length).toBe(1);

        const rareProwess = creatureCard('Prowess', 'rare');
        expect(missing.inspect([rareProwess], beginner).length).toBe(1);
    });

    it('satisfies missing-token-cards when a custom token links to a card', () => {
        const missingTokens = inspectionById('missing-token-cards');
        const maker = creatureCard('Create an Ichor token.');
        const helper = {
            name: 'Ichor Emblem + Helper',
            front: { name: 'Ichor Emblem', superType: 'Emblem' }
        };
        const project = {
            cards: [maker, helper],
            customTokens: [{ name: 'Ichor', linkedCard: 'Ichor Emblem + Helper' }]
        };
        expect(missingTokens.inspect([maker, helper], project)).toEqual([]);
        expect(missingTokens.inspectCard(maker, project)).toEqual([]);
        expect(missingTokens.inspect([maker], project).length).toBe(1);
    });
});
