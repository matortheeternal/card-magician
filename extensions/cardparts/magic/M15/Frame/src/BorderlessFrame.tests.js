function makeContext(urls) {
    const publish = image => ({
        publish: async () => (typeof image === 'string' ? image : '')
    });
    const record = (...values) => {
        for (const value of values)
            if (typeof value === 'string') urls.push(value);
    };
    const track = (...values) => { record(...values); return publish(values[0]); };
    return {
        maskImage: (image, mask) => track(image, mask),
        maskColor: mask => track(mask),
        maskedBlend: (base, overlay, mask) => track(base, overlay, mask),
        linearBlend: (first, second) => track(first, second),
        combineBlend: (first, second) => track(first, second),
    };
}

function makeCard(overrides = {}) {
    return {
        frame: 'borderlessDark',
        artSize: 'borderless',
        crownStyle: 'disabled',
        nyxStyle: 'disabled',
        pathStyle: 'disabled',
        vehicleStyle: 'disabled',
        snowStyle: 'disabled',
        scrollsStyle: 'disabled',
        draftStyle: 'disabled',
        miracleStyle: 'disabled',
        mutateStyle: 'disabled',
        alias: null,
        rulesText: '',
        resolved: { borderColor: 'black' },
        resolvedStamp: null,
        colorIdentity: {
            colors: [{ char: 'u' }],
            isHybrid: () => false,
            isMulticolor: () => false,
            isLand: () => false,
            isArtifact: () => false,
            isColorless: () => false,
        },
        getCardColorKey: () => 'u',
        isLand: () => false,
        isArtifact: () => false,
        isDFC: () => false,
        isFrontDFC: () => false,
        isBackDFC: () => false,
        isTransform: () => false,
        hasFaceSymbol: () => false,
        hasLevels: () => false,
        isMiracle: () => false,
        isSnow: () => false,
        isStation: () => false,
        ...overrides,
    };
}

async function resolveFrameAssets(FrameClass, cardOverrides) {
    const urls = [];
    const card = makeCard(cardOverrides);
    const frame = new FrameClass(card, makeContext(urls));
    const backgrounds = await frame.buildBackgrounds('frame', card);
    for (const { style } of backgrounds) {
        const match = style.backgroundImage?.match(/url\(['"]([^'"]+)['"]\)/);
        if (match?.[1]) urls.push(match[1]);
    }
    return { urls, backgrounds, frame };
}

const twoColors = {
    colorIdentity: {
        colors: [{ char: 'g' }, { char: 'u' }],
        isHybrid: () => false,
        isMulticolor: () => true,
        isLand: () => false,
        isArtifact: () => false,
        isColorless: () => false,
    },
    getCardColorKey: () => 'm',
};

function hasAsset(urls, ending) {
    return urls.some(url => decodeURIComponent(url).endsWith(ending));
}

const legendaryFront = {
    crownStyle: 'standard',
    faceSymbol: 'front_triangle',
    hasFaceSymbol: () => true,
    isDFC: () => true,
    isFrontDFC: () => true,
    isTransform: () => true,
};

const legendaryBack = {
    ...legendaryFront,
    faceSymbol: 'back_triangle',
    isFrontDFC: () => false,
    isBackDFC: () => true,
};

describe('BorderlessFrame', () => {
    let previousGame;
    let BorderlessDarkFrame;
    let BorderlessTintedFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: { colorFor: () => '#000000' },
            customManaSymbols: { customColor: () => null },
            ManaScribe: { ManaCost: {} },
            textStructures: { matchStatBox: () => null },
        };
        ({ default: BorderlessDarkFrame } = await import('./BorderlessDarkFrame.js'));
        ({ default: BorderlessTintedFrame } = await import('./BorderlessTintedFrame.js'));
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('matches its own look and rejects layouts it cannot draw', () => {
        const tintedCard = makeCard({ frame: 'borderlessTinted' });
        expect(BorderlessDarkFrame.matches(makeCard())).toBeTrue();
        expect(BorderlessDarkFrame.matches(tintedCard)).toBeFalse();
        expect(BorderlessTintedFrame.matches(tintedCard)).toBeTrue();
        expect(BorderlessTintedFrame.matches(makeCard())).toBeFalse();
        for (const layout of [
            { isStation: () => true },
            { hasLevels: () => true },
            { mutateStyle: 'standard' },
        ]) expect(BorderlessDarkFrame.matches(makeCard(layout))).toBeFalse();
        const doubleFaced = makeCard({ isDFC: () => true });
        expect(BorderlessDarkFrame.matches(doubleFaced)).toBeTrue();
        window.activeGame.textStructures.matchStatBox = () => ({ groups: {} });
        expect(BorderlessDarkFrame.matches(makeCard())).toBeFalse();
    });

    it('accepts frameless and falls back to borderless for other sizes', () => {
        const sizeOf = artSize =>
            new BorderlessDarkFrame(makeCard({ artSize }), {}).artSize;
        expect(sizeOf('frameless')).toBe('frameless');
        for (const artSize of ['standard', 'puma', 'clearTops', 'spacecraft', 'mutate'])
            expect(sizeOf(artSize)).toBe('borderless');
    });

    it('adds top and side borders on frameless cards, shaped for a crown', async () => {
        const plain = await resolveFrameAssets(BorderlessDarkFrame, {
            artSize: 'frameless', resolvedStamp: { backing: 'round' },
        });
        expect(hasAsset(plain.urls, '/mask/border/borderless_round.webp')).toBeTrue();
        expect(hasAsset(plain.urls, '/mask/border/frameless_sides.webp')).toBeTrue();
        const crowned = await resolveFrameAssets(BorderlessTintedFrame, {
            ...legendaryFront, artSize: 'frameless',
        });
        const crownMask = '/mask/border/frameless_sides_crown.webp';
        expect(hasAsset(crowned.urls, '/mask/border/borderless_notched.webp')).toBeTrue();
        expect(hasAsset(crowned.urls, crownMask)).toBeTrue();
    });

    it('draws frame and border in the shape of the stamp', async () => {
        const plain = await resolveFrameAssets(BorderlessDarkFrame, {});
        expect(hasAsset(plain.urls, '/frame/borderless dark/standard/u.webp')).toBeTrue();
        expect(hasAsset(plain.urls, '/mask/border/borderless.webp')).toBeTrue();

        for (const backing of ['round', 'triangle']) {
            const { urls } = await resolveFrameAssets(BorderlessTintedFrame, {
                resolvedStamp: { backing }
            });
            const framePath = `/frame/borderless tinted/${backing}/u.webp`;
            expect(hasAsset(urls, framePath)).toBeTrue();
            expect(hasAsset(urls, `/mask/border/borderless_${backing}.webp`)).toBeTrue();
        }
    });

    it('blends color pairs through a split mask', async () => {
        const across = await resolveFrameAssets(BorderlessDarkFrame, twoColors);
        expect(hasAsset(across.urls, '/mask/split/horizontal.webp')).toBeTrue();
        const down = await resolveFrameAssets(BorderlessDarkFrame, {
            ...twoColors,
            hybridStyle: ['vertical'],
        });
        expect(hasAsset(down.urls, '/mask/split/vertical.webp')).toBeTrue();
        expect(hasAsset(down.urls, '/mask/split/horizontal.webp')).toBeFalse();
    });

    it('keeps gold bars and colored arches on tinted artifacts', async () => {
        const { urls } = await resolveFrameAssets(BorderlessTintedFrame, {
            ...twoColors,
            crownStyle: 'standard',
            isArtifact: () => true,
            resolvedStamp: { backing: 'round' },
        });
        const maskPath = '/mask/borderless tinted/blend_artifact_multicolor_round.webp';
        expect(hasAsset(urls, maskPath)).toBeTrue();
        expect(hasAsset(urls, '/mask/crown/standard/blend_artifact.webp')).toBeTrue();
    });

    it('draws one crown for every crown style and opens it for an alias', async () => {
        for (const crownStyle of ['standard', 'nyx', 'companion', 'brawl']) {
            const card = { crownStyle };
            const { urls } = await resolveFrameAssets(BorderlessDarkFrame, card);
            expect(hasAsset(urls, '/element/crown/outlined/u.webp')).toBeTrue();
            expect(hasAsset(urls, '/mask/crown/borderless_alias.webp')).toBeFalse();
        }
        const { urls } = await resolveFrameAssets(BorderlessDarkFrame, {
            crownStyle: 'standard',
            alias: 'Alias',
        });
        expect(hasAsset(urls, '/element/alias/borderless/u.png')).toBeTrue();
        expect(hasAsset(urls, '/mask/crown/borderless_alias.webp')).toBeTrue();
    });

    it('uses land colors only on lands without colors', async () => {
        const land = { isLand: () => true };
        const colored = await resolveFrameAssets(BorderlessDarkFrame, land);
        expect(hasAsset(colored.urls, '/standard/u.webp')).toBeTrue();

        const colorless = await resolveFrameAssets(BorderlessDarkFrame, {
            ...land,
            alias: 'Alias',
            colorIdentity: { ...makeCard().colorIdentity, colors: [] },
            getCardColorKey: () => 'c',
        });
        expect(hasAsset(colorless.urls, '/standard/cl.webp')).toBeTrue();
        expect(hasAsset(colorless.urls, '/alias/borderless_land/c.png')).toBeTrue();
    });

    it('has its own power boxes, with one for vehicles', () => {
        const vehicle = makeCard({ vehicleStyle: 'standard' });
        const dark = new BorderlessDarkFrame(vehicle, makeContext([]));
        const tinted = new BorderlessTintedFrame(makeCard(), makeContext([]));
        expect(dark.getPtPath(vehicle)).toMatch(/borderless\/v\.png$/);
        expect(tinted.getPtPath(makeCard()))
            .toMatch(/\/element\/pt\/borderless_tinted\/u\.png$/);
    });
    it('draws the symbol on the left and a notch on transforming fronts', async () => {
        const { urls, backgrounds } = await resolveFrameAssets(
            BorderlessDarkFrame, legendaryFront);
        for (const ending of [
            '/frame/borderless dark/standard_notched/u.webp',
            '/mask/border/borderless_notched.webp',
            '/mask/frame/borderless_no_name.webp',
            '/element/node/borderless dark/circle/u.png',
            '/element/crown/outlined_symbol/u.webp',
        ]) expect(hasAsset(urls, ending)).withContext(ending).toBeTrue();
        expect(backgrounds.some(({ id }) => id === 'node-right')).toBeFalse();
    });

    it('mirrors the symbol and leaves out the notch on backs', async () => {
        const { urls, backgrounds } = await resolveFrameAssets(
            BorderlessTintedFrame, legendaryBack);
        for (const ending of [
            '/frame/borderless tinted/standard/u.webp',
            '/mask/border/borderless.webp',
            '/element/node/borderless tinted/circle_right/u.png',
            '/element/crown/outlined_symbol_right/u.webp',
        ]) expect(hasAsset(urls, ending)).withContext(ending).toBeTrue();
        expect(backgrounds.some(({ id }) => id === 'node-right')).toBeTrue();
    });

    it('keeps older back symbols on the left', () => {
        const night = makeCard({ ...legendaryBack, faceSymbol: 'night' });
        const frame = new BorderlessDarkFrame(night, makeContext([]));
        expect(frame.nodeSubfolder).toBe('circle');
        expect(frame.symbolCrownSubfolder).toBe('outlined_symbol');
    });

    it('points the end of modal symbols only without a crown', () => {
        const modal = { ...legendaryFront, faceSymbol: 'modal_front/red' };
        const crowned = new BorderlessDarkFrame(makeCard(modal), makeContext([]));
        const plainCard = makeCard({ ...modal, crownStyle: 'disabled' });
        const plain = new BorderlessDarkFrame(plainCard, makeContext([]));
        expect(crowned.nodeSubfolder).toBe('circle');
        expect(plain.nodeSubfolder).toBe('eye');
    });

    it('combines the notch with a stamp and shows it for meld cards', async () => {
        const { urls } = await resolveFrameAssets(BorderlessDarkFrame, {
            faceSymbol: 'meld',
            hasFaceSymbol: () => true,
            resolvedStamp: { backing: 'round' },
        });
        expect(hasAsset(urls, '/borderless dark/round_notched/u.webp')).toBeTrue();
        expect(hasAsset(urls, '/border/borderless_round_notched.webp')).toBeTrue();
    });

    it('draws the vignette only on dark lands with two colors', async () => {
        const land = { ...twoColors, isLand: () => true };
        const framePath = '/frame/borderless dark dual land/standard/g.webp';
        const dual = await resolveFrameAssets(BorderlessDarkFrame, land);
        const spell = await resolveFrameAssets(BorderlessDarkFrame, twoColors);
        const single = await resolveFrameAssets(BorderlessDarkFrame, {
            isLand: () => true
        });
        const artifact = await resolveFrameAssets(BorderlessDarkFrame, {
            ...land,
            isArtifact: () => true,
        });
        expect(hasAsset(dual.urls, framePath)).toBeTrue();
        for (const { urls } of [spell, single, artifact])
            expect(urls.some(url => url.includes('dual'))).toBeFalse();
    });

    it('draws devoid cards in silver around a colored name bar', async () => {
        const devoid = { rulesText: 'Devoid', crownStyle: 'standard' };
        const { urls, frame } = await resolveFrameAssets(BorderlessDarkFrame, devoid);
        expect(hasAsset(urls, '/frame/borderless dark/standard/u.webp')).toBeTrue();
        expect(hasAsset(urls, '/frame/borderless dark/standard/c.webp')).toBeTrue();
        expect(hasAsset(urls, '/mask/borderless dark/blend_devoid.webp')).toBeTrue();
        expect(hasAsset(urls, '/crown/outlined/c.webp')).toBeTrue();
        expect(hasAsset(urls, '/crown/outlined/u.webp')).toBeFalse();
        expect(frame.getPtKey(frame.card)).toBe('c');
    });
});
