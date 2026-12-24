const LEFT_BLEND = [0.2436, 0, 0.3358, 0];
const RIGHT_BLEND = [0.7044, 0, 0.7966, 0];

function makeContext(blends) {
    const publish = image => ({
        publish: async () => (typeof image === 'string' ? image : '')
    });
    return {
        maskColor: publish,
        maskedBlend(base, overlay, mask) {
            blends.push({ base, overlay, mask });
            return publish(base);
        },
        linearBlend(first, second, ...coords) {
            blends.push({ first, second, coords });
            return publish(first);
        },
    };
}

function makeHalf(chars) {
    const [first] = chars;
    return {
        colorIdentity: {
            colors: chars.map(char => ({ char })),
            isHybrid: () => false,
            isMulticolor: () => chars.length > 1,
            isLand: () => false,
            isArtifact: () => false,
        },
        getCardColorKey: () => (chars.length > 1 ? 'm' : first),
        isLand: () => false,
        isArtifact: () => false,
    };
}

function makeCard({ left = ['w'], right = ['u'], ...overrides } = {}) {
    return {
        frame: 'borderlessDark',
        resolved: { borderColor: 'black' },
        resolvedStamp: null,
        bottom: makeHalf(left),
        top: makeHalf(right),
        ...overrides,
    };
}

describe('RoomBorderlessDarkFrame', () => {
    let previousGame;
    let RoomFrame;
    let RoomBorderlessDarkFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: { colorFor: () => '#000000' },
            customManaSymbols: { customColor: () => null },
        };
        ({ default: RoomFrame } = await import('./RoomFrame.js'));
        ({ default: RoomBorderlessDarkFrame }
            = await import('./RoomBorderlessDarkFrame.js'));
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    async function build(overrides) {
        const blends = [];
        const card = makeCard(overrides);
        const frame = new RoomBorderlessDarkFrame(card, makeContext(blends));
        const backgrounds = await frame.buildBackgrounds('frame', card);
        return { frame, backgrounds, blends };
    }

    it('is used only for the borderless dark choice', () => {
        expect(RoomBorderlessDarkFrame.matches({ frame: 'borderlessDark' })).toBe(true);
        expect(RoomBorderlessDarkFrame.matches({ frame: 'standard' })).toBe(false);
        expect(RoomBorderlessDarkFrame.matches({})).toBe(false);
        expect(RoomFrame.matches({})).toBe(true);
    });

    it('draws the frame over the border', async () => {
        const { backgrounds } = await build();
        const order = [...backgrounds].sort((a, b) => a.style.zIndex - b.style.zIndex);
        expect(order.map(({ id }) => id)).toEqual(['border', 'borderlessDark']);
    });

    it('joins the colors of the two halves with its own mask', async () => {
        const { blends } = await build();
        expect(blends.length).toBe(1);
        expect(blends[0].base).toContain('borderless/frame/w.webp');
        expect(blends[0].overlay).toContain('borderless/frame/u.webp');
        expect(blends[0].mask).toContain('borderless/mask/halves.webp');
    });

    it('blends two colors around the middle of each half', async () => {
        const { blends } = await build({ left: ['w', 'u'], right: ['b', 'g'] });
        const coords = blends.filter(blend => blend.coords).map(blend => blend.coords);
        expect(coords).toEqual([LEFT_BLEND, RIGHT_BLEND]);
    });

    it('gives a half with two colors a gold name bar', async () => {
        const { blends } = await build({ left: ['w', 'u'] });
        const gold = blends.filter(({ mask }) => mask?.includes('blend_multicolor'));
        expect(gold.length).toBe(1);
        expect(gold[0].overlay).toContain('borderless/frame/m.webp');
    });

    it('shapes the border around the stamp', async () => {
        const shapeFor = async resolvedStamp => {
            const { frame } = await build({ resolvedStamp });
            return frame.borderMaskUrl.split('/').pop();
        };
        expect(await shapeFor({ backing: 'round' })).toBe('round.webp');
        expect(await shapeFor({ backing: 'triangle' })).toBe('triangle.webp');
        expect(await shapeFor(null)).toBe('standard.webp');
    });
});
