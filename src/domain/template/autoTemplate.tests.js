import { matchAutoTemplate } from './autoTemplate.js';

describe('Auto template rules', () => {
    const saga = {
        id: 'magic/M15/Saga',
        autoMatch: { superType: ['Enchantment'], subType: ['Saga'] }
    };
    const sagaCreature = {
        id: 'magic/M15/SagaCreature',
        autoMatch: { superType: ['Enchantment', 'Creature'], subType: ['Saga'] }
    };

    it('requires whole words and every configured term, ignoring case and order', () => {
        const templates = [saga, sagaCreature];
        expect(matchAutoTemplate(templates, {
            superType: 'Legendary CREATURE enchantment', subType: 'Saga'
        })).toBe(sagaCreature);
        expect(matchAutoTemplate(templates, {
            superType: 'Enchantment', subType: 'Saga'
        })).toBe(saga);
        expect(matchAutoTemplate(templates, {
            superType: 'Creature Enchantment', subType: 'Sagas'
        })).toBeUndefined();
    });

    it('breaks ties by template ID independently of registration order', () => {
        const classic = { ...saga, id: 'magic/Classic/Saga' };
        const face = { superType: 'Enchantment', subType: 'Saga' };
        expect(matchAutoTemplate([saga, classic], face)).toBe(classic);
        expect(matchAutoTemplate([classic, saga], face)).toBe(classic);
    });

    it('accepts any one of several rules', () => {
        const classOrCase = {
            id: 'magic/M15/Class',
            autoMatch: [
                { superType: ['Enchantment'], subType: ['Class'] },
                { superType: ['Enchantment'], subType: ['Case'] }
            ]
        };
        const match = subType => matchAutoTemplate(
            [saga, classOrCase], { superType: 'Enchantment', subType }
        );
        expect(match('Class')).toBe(classOrCase);
        expect(match('Case')).toBe(classOrCase);
        expect(match('Shrine')).toBeUndefined();
    });

    it('skips templates with absent, empty or unknown match rules', () => {
        const templates = [
            { id: 'No rule' },
            { id: 'Empty', autoMatch: {} },
            { id: 'Unknown', autoMatch: { rarity: ['Rare'] } }
        ];
        expect(matchAutoTemplate(templates, { rarity: 'Rare' })).toBeUndefined();
    });
});
