import CardStamps from './CardStamps.js';

describe('Card stamps', () => {
    const manager = { collection: [] };
    const stamps = new CardStamps(manager);

    function defaultStamp(project, ...rarities) {
        return rarities.map(rarity => stamps.defaultStampId(project, rarity));
    }

    afterEach(() => {
        manager.collection = [];
    });

    it('holostamps only rares by default', () => {
        expect(defaultStamp({}, 'common', 'uncommon', 'rare', 'mythic', 'special'))
            .toEqual([null, null, 'standard', 'standard', 'standard']);
    });

    it('applies the project stamp behavior and default stamp', () => {
        const project = { stampBehavior: 'raresHoloOthersFlat', defaultStamp: 'heart' };
        expect(defaultStamp(project, 'common', 'mythic'))
            .toEqual(['flat/heart', 'heart']);
        expect(defaultStamp({ stampBehavior: 'allFlat' }, 'rare'))
            .toEqual(['flat/standard']);
        expect(defaultStamp({ stampBehavior: 'none' }, 'rare')).toEqual([null]);
    });

    it('offers custom stamps alongside the built-in stamps', () => {
        manager.collection = [{
            id: 'custom_owl', name: 'Owl', backing: 'triangle',
            image: { imageUrl: 'owl.png' }
        }, {
            id: 'custom_blank', name: 'Blank', backing: 'round'
        }];
        const owl = stamps.findKind('custom_owl');
        expect(owl.imageUrls).toEqual({ holo: 'owl.png', flat: 'owl.png' });
        expect(stamps.findKind('custom_blank')).toBeUndefined();
        expect(defaultStamp({ defaultStamp: 'custom_owl' }, 'rare'))
            .toEqual(['custom_owl']);
    });

    it('falls back to the standard stamp when the default stamp is missing', () => {
        expect(defaultStamp({ defaultStamp: 'custom_deleted' }, 'rare'))
            .toEqual(['standard']);
    });
});
