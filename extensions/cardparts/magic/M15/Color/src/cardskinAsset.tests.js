import cardskinAsset from './cardskinAsset.js';

describe('cardskin assets', () => {
    const files = new Set([
        'magic/M15/Frame/frame/standard/x.jpg',
        'magic/M15/Frame/element/stamp notch/round/x.png'
    ]);
    const cardskin = {
        has: path => files.has(path),
        url: path => `/extensions/cardskins/skin/${path}`
    };
    const color = { cardskin: { id: 'skin', color: 'x' } };
    const cardparts = '/extensions/cardparts/magic/M15/Frame/assets';
    let previousGame;

    beforeEach(() => {
        previousGame = window.activeGame;
        window.activeGame = { getCardskin: id => id === 'skin' ? cardskin : undefined };
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('finds the bound color in the cardskin mirror of a cardpart asset', () => {
        const url = cardskinAsset(color, key => `${cardparts}/frame/standard/${key}.jpg`);
        expect(url).toBe(`/extensions/cardskins/skin/${[...files][0]}`);
    });

    it('decodes encoded asset paths', () => {
        const pathFor = key => `${cardparts}/element/stamp%20notch/round/${key}.png`;
        expect(cardskinAsset(color, pathFor)).toContain('stamp notch/round/x.png');
    });

    it('ignores missing files, cardskins and bindings', () => {
        const pathFor = key => `${cardparts}/frame/back/${key}.jpg`;
        expect(cardskinAsset(color, pathFor)).toBeNull();
        const otherCardskin = { cardskin: { id: 'other', color: 'x' } };
        expect(cardskinAsset(otherCardskin, pathFor)).toBeNull();
        expect(cardskinAsset({ cardskin: null }, pathFor)).toBeNull();
        expect(cardskinAsset(null, pathFor)).toBeNull();
    });
});
