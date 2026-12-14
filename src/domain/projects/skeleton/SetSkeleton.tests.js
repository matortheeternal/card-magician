import SetSkeleton, { createSkeletonSlot } from './SetSkeleton.js';
import { copySlotToRealCard } from './promoteSkeletonSlot.js';

class FakeCard {
    constructor(data = {}) {
        Object.assign(this, { front: {}, notes: '', tags: [], ...data });
    }
}

describe('SetSkeleton', () => {
    it('creates skeleton slots marked non-enumerably', () => {
        const skeleton = SetSkeleton.fromData({
            name: 'Test Skeleton',
            game: 'magic',
            cards: [{ front: { name: 'CW01', rarity: 'common' } }]
        }, FakeCard);
        expect(skeleton.name).toBe('Test Skeleton');
        expect(skeleton.slots.length).toBe(1);
        expect(skeleton.slots[0].isSkeletonSlot).toBeTrue();
        expect(Object.keys(skeleton.slots[0])).not.toContain('isSkeletonSlot');
    });

    it('adds and removes skeleton slots cleanly', () => {
        const skeleton = new SetSkeleton({ name: 'Demo', game: 'magic' });
        const first = skeleton.addSlot(FakeCard, { front: { name: 'CW01' } });
        const second = skeleton.addSlot(FakeCard, { front: { name: 'CW02' } });
        expect(skeleton.slots).toEqual([first, second]);
        skeleton.removeSlots([first]);
        expect(skeleton.slots).toEqual([second]);
    });

    it('copies a skeleton slot into a real card without the skeleton marker', () => {
        const slot = createSkeletonSlot(FakeCard, {
            front: { name: 'CW01', rarity: 'common' },
            notes: 'Flyer',
            tags: ['archetype-wu']
        });
        const card = copySlotToRealCard(slot, null, FakeCard);
        expect(card.isSkeletonSlot).toBeUndefined();
        expect(card.front.name).toBe('CW01');
        expect(card.front.rarity).toBe('common');
        expect(card.notes).toBe('Flyer');
        expect(card.tags).toEqual(['archetype-wu']);
    });
});
