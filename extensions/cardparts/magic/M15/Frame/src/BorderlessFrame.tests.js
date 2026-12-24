function makeContext(urls) {
    const publish = image => ({
        publish: async () => (typeof image === 'string' ? image : '')
    });
    const record = value => {
        if (typeof value === 'string') urls.push(value);
    };
    return {
        maskImage(image, mask) {
            record(image);
            record(mask);
            return publish(image);
        },
        maskColor(mask) {
            record(mask);
            return publish(mask);
        },
        maskedBlend(base, overlay, mask) {
            record(base);
            record(overlay);
            record(mask);
            return publish(base);
        },
        linearBlend(first, second) {
            record(first);
            record(second);
            return publish(first);
        },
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
            textStructures: { matchPrototype: () => null },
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
            { isDFC: () => true },
            { isStation: () => true },
            { hasLevels: () => true },
            { mutateStyle: 'standard' },
        ]) expect(BorderlessDarkFrame.matches(makeCard(layout))).toBeFalse();
        window.activeGame.textStructures.matchPrototype = () => ({ groups: {} });
        expect(BorderlessDarkFrame.matches(makeCard())).toBeFalse();
    });

    it('always uses the borderless art size', () => {
        for (const artSize of ['standard', 'puma', 'clearTops', 'spacecraft', 'mutate']) {
            const frame = new BorderlessDarkFrame(makeCard({ artSize }), makeContext([]));
            expect(frame.artSize).toBe('borderless');
        }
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
});
