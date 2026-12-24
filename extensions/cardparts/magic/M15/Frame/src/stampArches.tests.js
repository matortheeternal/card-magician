const FACES = {
    single: {},
    front: { isFrontDFC: () => true },
    transformFront: { isFrontDFC: () => true, isTransform: () => true },
    back: { isBackDFC: () => true }
};

function makeFrame(FrameClass, card = {}) {
    return new FrameClass({ resolvedStamp: { backing: 'round' }, ...card }, {});
}

function notchFolder(FrameClass, card) {
    const folder = decodeURIComponent(makeFrame(FrameClass, card).stampNotchFolder);
    return folder.split('/element/stamp notch/')[1];
}

function backingFolder(FrameClass, card) {
    const folder = decodeURIComponent(makeFrame(FrameClass, card).stampBackingFolder);
    return folder.split('/magic/M15/')[1];
}

async function loadFrames() {
    const modules = await Promise.all([
        import('./StandardFrame.js'),
        import('./DKAFrame.js'),
        import('./ClearFrame.js'),
        import('./PlaneshiftedFrame.js'),
        import('./FNMPromoFrame.js'),
        import('./InvertedFrame.js'),
        import('./DevoidFrame.js'),
        import('../../WalkerFrame/src/WalkerFrame.js'),
        import('../../AdventureFrame/src/AdventureFrame.js'),
        import('../../AdventureFrame/src/AdventureFlatFrame.js'),
        import('../../AftermathFrame/src/AftermathFrame.js'),
        import('../../TokenFrame/src/TokenFrame.js'),
    ]);
    return modules.map(module => module.default);
}

describe('stamp arches', () => {
    let previousGame;
    let StandardFrame;
    let DKAFrame;
    let ClearFrame;
    let PlaneshiftedFrame;
    let FNMPromoFrame;
    let InvertedFrame;
    let DevoidFrame;
    let WalkerFrame;
    let AdventureFrame;
    let AdventureFlatFrame;
    let AftermathFrame;
    let TokenFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = { ManaScribe: { ManaCost: {} } };
        [
            StandardFrame,
            DKAFrame,
            ClearFrame,
            PlaneshiftedFrame,
            FNMPromoFrame,
            InvertedFrame,
            DevoidFrame,
            WalkerFrame,
            AdventureFrame,
            AdventureFlatFrame,
            AftermathFrame,
            TokenFrame,
        ] = await loadFrames();
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('matches the arch to the pinline of each face', () => {
        const faces = Object.values(FACES);
        const folders = FrameClass => faces.map(face => notchFolder(FrameClass, face));
        expect(folders(StandardFrame))
            .toEqual(['round', 'round/front', 'round/front', 'round/back']);
        expect(folders(DKAFrame))
            .toEqual(['', '/front', '/front', '/back'].map(face => `round/dka${face}`));
        expect(folders(ClearFrame))
            .toEqual(['round', 'round', 'round/front', 'round']);
        expect(folders(WalkerFrame))
            .toEqual(['round', 'round', 'round', 'round']);
    });

    it('gives frames with their own pinline their own arch', () => {
        const folders = [PlaneshiftedFrame, FNMPromoFrame, InvertedFrame, DevoidFrame]
            .map(FrameClass => notchFolder(FrameClass));
        expect(folders)
            .toEqual(['round/shifted', 'round/fnm', 'round/inverted', 'round/devoid']);
    });

    it('shares one cut mask between all arches of a shape', () => {
        const mask = decodeURIComponent(makeFrame(PlaneshiftedFrame).stampNotchMaskUrl);
        expect(mask.endsWith('/mask/stamp notch/round.webp')).toBeTrue();
    });

    it('uses thin arches where adventure pages cover the pinline', () => {
        const own = 'AdventureFrame/assets/element/stamp/round/page';
        const shared = 'Frame/assets/element/stamp/round';
        expect(backingFolder(AdventureFrame)).toBe(own);
        expect(backingFolder(AdventureFrame, FACES.back)).toBe(`${own}/back`);
        expect(backingFolder(AdventureFlatFrame)).toBe(shared);
        expect(backingFolder(AdventureFlatFrame, FACES.front))
            .toBe(`${shared}/front`);
    });

    it('matches token arches to the height of the frame', () => {
        expect(backingFolder(TokenFrame, { isTall: () => true }))
            .toBe('TokenFrame/assets/element/stamp/round/tall');
    });

    it('continues the color change of the pinline inside the arch', () => {
        const cardX = share => 318 + share * 112;
        const [start, , end] = makeFrame(TokenFrame).stampBackingBlendCoords;
        expect(cardX(start)).toBeCloseTo(750 * 0.4);
        expect(cardX(end)).toBeCloseTo(750 * 0.6);
    });

    it('shows only the lower color where the pinline does not change color', () => {
        const vertical = makeFrame(TokenFrame, { hybridStyle: ['vertical'] });
        const frames = [vertical, makeFrame(AftermathFrame)];
        for (const { stampBackingBlendCoords: [, , end] } of frames)
            expect(end).toBeLessThan(0);
    });
});
