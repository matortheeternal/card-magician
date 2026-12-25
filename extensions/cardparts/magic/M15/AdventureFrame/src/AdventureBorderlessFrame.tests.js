const NO_COLORS = [];

function makeContext(blends) {
    const publish = image => ({
        publish: async () => (typeof image === 'string' ? image : '')
    });
    return {
        maskImage: publish,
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

function identity(chars) {
    return {
        colors: chars.map(char => ({ char })),
        isHybrid: () => false,
        isMulticolor: () => chars.length > 1,
        isLand: () => false,
        isArtifact: () => false,
        isColorless: () => !chars.length,
    };
}

function makeCard(overrides = {}) {
    return {
        frame: 'normal',
        artSize: 'borderless',
        pageStyle: 'name_and_type',
        crownStyle: 'disabled',
        scrollsStyle: 'disabled',
        alias: null,
        rulesText: '',
        resolved: { borderColor: 'black' },
        resolvedStamp: null,
        colorIdentity: identity(['u']),
        getCardColorKey: () => 'u',
        isLand: () => false,
        isArtifact: () => false,
        adventure: {
            colorIdentity: identity(['r']),
            getCardColorKey: () => 'r',
        },
        ...overrides,
    };
}

describe('AdventureBorderlessFrame', () => {
    let previousGame;
    let AdventureBorderlessFrame;
    let AdventureBorderlessDarkFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: { colorFor: () => '#000000' },
            customManaSymbols: { customColor: () => null },
            ManaScribe: { ManaCost: {} },
        };
        ({ default: AdventureBorderlessFrame }
            = await import('./AdventureBorderlessFrame.js'));
        ({ default: AdventureBorderlessDarkFrame }
            = await import('./AdventureBorderlessDarkFrame.js'));
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    async function build(FrameClass, overrides) {
        const blends = [];
        const card = makeCard(overrides);
        const frame = new FrameClass(card, makeContext(blends));
        const backgrounds = await frame.buildBackgrounds('frame', card);
        const imageOf = id => decodeURIComponent(
            backgrounds.find(bg => bg.id === id)?.style.backgroundImage ?? ''
        );
        return { blends, imageOf, ids: backgrounds.map(bg => bg.id) };
    }

    it('takes the borderless art size, except on the spotlight frame', () => {
        const matches = card => AdventureBorderlessFrame.matches(makeCard(card));
        expect(matches({})).toBeTrue();
        expect(matches({ reversePages: true })).toBeTrue();
        expect(matches({ frame: 'spotlight' })).toBeFalse();
        expect(matches({ artSize: 'standard' })).toBeFalse();
    });

    it('draws the pages below the border and the frame', async () => {
        const { ids, imageOf } = await build(AdventureBorderlessFrame, {});
        expect(ids).toEqual(['first-page', 'second-page', 'border', 'adventure']);
        expect(imageOf('first-page')).toContain('/page/name_and_type/r.webp');
        expect(imageOf('second-page')).toContain('/page/right/u.webp');
        expect(imageOf('adventure')).toContain('/frame/spell/standard/u.webp');
    });

    it('draws unprinted page styles as the closest one', async () => {
        const styles = { name_and_type_omen: 'name_and_type', name_flat: 'name' };
        for (const [pageStyle, tabs] of Object.entries(styles)) {
            const { imageOf } = await build(AdventureBorderlessFrame, { pageStyle });
            expect(imageOf('first-page')).toContain(`/page/${tabs}/r.webp`);
        }
    });

    it('uses light bars and land pages on lands', async () => {
        const land = { isLand: () => true, resolvedStamp: { backing: 'triangle' } };
        const blue = await build(AdventureBorderlessFrame, land);
        expect(blue.imageOf('adventure')).toContain('/frame/land/triangle/u.webp');
        expect(blue.imageOf('second-page')).toContain('/page/right/ul.webp');
        const colorless = await build(AdventureBorderlessFrame, {
            ...land,
            colorIdentity: identity(NO_COLORS),
            getCardColorKey: () => 'c',
        });
        expect(colorless.imageOf('adventure')).toContain('/frame/land/triangle/cl.webp');
    });

    it('blends two colors inside each page, also on reversed cards', async () => {
        const twoColors = {
            colorIdentity: identity(['g', 'u']),
            getCardColorKey: () => 'm',
        };
        const pageBlend = ({ blends }) => blends.find(
            ({ first }) => first?.includes('/page/')
        );
        const normal = pageBlend(await build(AdventureBorderlessFrame, twoColors));
        expect(normal.coords).toEqual([0.672, 0, 0.759, 0]);
        const reversed = pageBlend(await build(AdventureBorderlessFrame, {
            ...twoColors,
            reversePages: true,
        }));
        expect(reversed.coords).toEqual([0.759, 0, 0.672, 0]);
    });

    it('draws the dark look without a border and with dividers', async () => {
        const { ids, imageOf } = await build(AdventureBorderlessDarkFrame, {
            frame: 'borderlessDark',
            pageStyle: 'name_flat',
        });
        expect(ids).toEqual(['borderlessDark', 'dividers']);
        expect(imageOf('dividers')).toContain('/dividers/name.webp');
        const stamped = await build(AdventureBorderlessDarkFrame, {
            frame: 'borderlessDark',
            resolvedStamp: { backing: 'round' },
        });
        expect(stamped.imageOf('stamp-line')).toContain('/stamp line/round.webp');
    });
});
