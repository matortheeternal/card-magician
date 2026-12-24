import CardFrame from './CardFrame.js';
import Crowns from './mixins/Crowns.js';
import Frame from './mixins/Frame.js';

const SPLIT_MASK = '/mask/split.webp';
const CROWN_SPLIT_MASK = '/mask/crown_split.webp';

class SplitFrame extends CardFrame.with(Frame, Crowns) {
    get colorSplitMaskUrl() {
        return SPLIT_MASK;
    }

    get frameBlendMaskFolder() {
        return null;
    }

    get crownBlendMaskFolder() {
        return null;
    }
}

class SeparateCrownSplitFrame extends SplitFrame {
    get crownColorSplitMaskUrl() {
        return CROWN_SPLIT_MASK;
    }
}

function makeCard(overrides = {}) {
    return {
        artSize: 'standard',
        crownStyle: 'standard',
        hybridStyle: [],
        colorIdentity: {
            colors: [{ char: 'u' }, { char: 'b' }],
            isHybrid: () => false,
            isMulticolor: () => true,
            isLand: () => false,
            isArtifact: () => false,
        },
        ...overrides,
    };
}

function makeContext() {
    const image = { publish: async () => '' };
    return {
        maskImage: () => image,
        maskedBlend: jasmine.createSpy('maskedBlend').and.returnValue(image),
        linearBlend: jasmine.createSpy('linearBlend').and.returnValue(image),
    };
}

async function buildFrame(FrameClass, cardOverrides) {
    const card = makeCard(cardOverrides);
    const context = makeContext();
    await new FrameClass(card, context).buildBackgrounds('frame', card);
    return context;
}

function splitMasks(context) {
    return context.maskedBlend.calls.allArgs().map(([, , mask]) => mask);
}

describe('CardFrame two-color edge', () => {
    let previousGame;

    beforeEach(() => {
        previousGame = window.activeGame;
        window.activeGame = { customManaSymbols: { customColor: () => null } };
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('fades between colors when the frame has no split mask', async () => {
        const context = await buildFrame(CardFrame.with(Frame, Crowns));

        expect(context.linearBlend).toHaveBeenCalledTimes(2);
        expect(splitMasks(context)).not.toContain(SPLIT_MASK);
    });

    it('uses the split mask for the frame and the crown', async () => {
        const context = await buildFrame(SplitFrame);

        expect(splitMasks(context)).toEqual([SPLIT_MASK, SPLIT_MASK]);
        expect(context.linearBlend).not.toHaveBeenCalled();
    });

    it('lets the crown use its own split mask', async () => {
        const context = await buildFrame(SeparateCrownSplitFrame);

        expect(splitMasks(context)).toEqual([SPLIT_MASK, CROWN_SPLIT_MASK]);
    });

    it('fades from top to bottom for vertical hybrids', async () => {
        const context = await buildFrame(SplitFrame, { hybridStyle: ['vertical'] });
        const [, , ...coordinates] = context.linearBlend.calls.first().args;

        expect(coordinates).toEqual([0, 0.4, 0, 0.6]);
        expect(splitMasks(context)).toEqual([]);
    });

    it('takes cards that add any color for neither colorless nor two-color', () => {
        const frameFor = (colors, addsAnyColor) => new CardFrame({
            colorIdentity: { colors, hasAnyColorSource: () => addsAnyColor }
        });
        const pair = [{ char: 'w' }, { char: 'u' }];
        expect(frameFor([], false).isWithoutColor).toBeTrue();
        expect(frameFor([], true).isWithoutColor).toBeFalse();
        for (const addsAnyColor of [true, false]) {
            const frame = frameFor(pair, addsAnyColor);
            expect(frame.isTwoColor(frame.card)).toBe(!addsAnyColor);
        }
    });
});
