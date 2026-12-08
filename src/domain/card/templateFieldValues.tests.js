import { applyTemplateFieldValues } from './templateFieldValues.js';
import { useGame } from '../../shared/testing/gameFixture.js';

describe('Template field values', () => {
    useGame('magic');

    it('assigns the field values declared by each face template', () => {
        const card = {
            front: { template: 'magic/M15/Token', rarity: 'rare', name: 'Soldier' },
            back: { template: 'magic/M20/Emblem', rarity: 'rare' }
        };
        applyTemplateFieldValues(card, ['front', 'back']);
        expect(card.front).toEqual({
            template: 'magic/M15/Token', rarity: 'token', centerText: 'short',
            name: 'Soldier'
        });
        expect(card.back.rarity).toBe('emblem');
    });

    it('keeps values on faces whose template declares none', () => {
        const front = { template: 'magic/M15/Main', rarity: 'token' };
        const card = { front };
        applyTemplateFieldValues(card, ['front']);
        expect(card.front).toBe(front);
    });

    it('uses the resolved auto template', () => {
        const card = { front: { template: 'auto', superType: 'Token Creature' } };
        applyTemplateFieldValues(card, ['front']);
        expect(card.front.rarity).toBe('token');
    });
});
