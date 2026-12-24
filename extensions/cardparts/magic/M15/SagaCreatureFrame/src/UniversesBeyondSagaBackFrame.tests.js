import UniversesBeyondSagaBackFrame from './UniversesBeyondSagaBackFrame.js';

function makeCard(overrides = {}) {
    return {
        ubStyle: 'standard',
        faceSymbol: 'back_triangle',
        isBackDFC: () => true,
        hasFaceSymbol: () => true,
        ...overrides,
    };
}

describe('UniversesBeyondSagaBackFrame', () => {
    it('matches only backs in the Universes Beyond style', () => {
        const front = makeCard({ isBackDFC: () => false });
        const ordinaryBack = makeCard({ ubStyle: 'disabled' });

        expect(UniversesBeyondSagaBackFrame.matches(makeCard())).toBeTrue();
        expect(UniversesBeyondSagaBackFrame.matches(front)).toBeFalse();
        expect(UniversesBeyondSagaBackFrame.matches(ordinaryBack)).toBeFalse();
    });

    it('resolves the back frame, its symbol and the crown without sides', () => {
        const frame = new UniversesBeyondSagaBackFrame(makeCard(), {});

        expect(frame.frameFolder.endsWith('/frame/beyond_back')).toBeTrue();
        expect(frame.nodeId).toBe('beyond-node-right');
        expect(frame.crownFolder.endsWith('/element/crown/beyond_nyx')).toBeTrue();
        expect(frame.crownMasks.map(url => url.split('/mask/')[1])).toEqual([
            'crown/beyond_right_symbol.webp',
            'crown/beyond_back.webp',
        ]);
    });
});
