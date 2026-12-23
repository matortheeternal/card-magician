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
        frame: 'standard',
        artSize: 'standard',
        crownStyle: 'disabled',
        nyxStyle: 'disabled',
        pathStyle: 'disabled',
        vehicleStyle: 'disabled',
        snowStyle: 'disabled',
        scrollsStyle: 'disabled',
        draftStyle: 'disabled',
        miracleStyle: 'disabled',
        alias: null,
        resolved: { borderColor: 'black' },
        resolvedStamp: null,
        colorIdentity: {
            colors: [{ char: 'w' }],
            isHybrid: () => false,
            isMulticolor: () => false,
            isLand: () => false,
            isArtifact: () => false,
            isColorless: () => false,
        },
        getCardColorKey: () => 'w',
        isLand: () => false,
        isArtifact: () => false,
        isDFC: () => false,
        isFrontDFC: () => false,
        isBackDFC: () => false,
        isTransform: () => false,
        hasFaceSymbol: () => false,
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
    return urls;
}

describe('StandardFrame mask resolution', () => {
    let previousGame;
    let StandardFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: { colorFor: () => '#000000' },
            customManaSymbols: { customColor: () => null },
            ManaScribe: { ManaCost: {} },
            textStructures: { matchPrototype: () => null },
        };
        ({ default: StandardFrame } = await import('./StandardFrame.js'));
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('resolves crown and miracle masks for borderless miracles', async () => {
        const urls = await resolveFrameAssets(StandardFrame, {
            artSize: 'borderless',
            crownStyle: 'standard',
            miracleStyle: 'standard',
            isMiracle: () => true,
        });

        const crownMask = '/mask/frame/crown_miracle_borderless.webp';
        expect(urls.some(u => u.endsWith(crownMask))).toBeTrue();
        expect(urls.some(u => u.endsWith('/mask/miracle/onlypoint.webp'))).toBeTrue();
        expect(urls.some(u => u.includes('mask/crown/miracle_borderless'))).toBeFalse();
    });

    it('uses pointcrown mask for standard-art legendary miracles', async () => {
        const urls = await resolveFrameAssets(StandardFrame, {
            artSize: 'standard',
            crownStyle: 'standard',
            miracleStyle: 'standard',
            isMiracle: () => true,
        });

        expect(urls.some(u => u.endsWith('/mask/miracle/pointcrown.webp'))).toBeTrue();
    });

    it('omits nonexistent alias blend masks on multicolor/artifact aliases', async () => {
        const multiUrls = await resolveFrameAssets(StandardFrame, {
            artSize: 'borderless',
            crownStyle: 'standard',
            alias: 'Zilortha, Strength Incarnate',
            colorIdentity: {
                colors: [{ char: 'r' }, { char: 'g' }],
                isHybrid: () => false,
                isMulticolor: () => true,
                isLand: () => false,
                isArtifact: () => false,
                isColorless: () => false,
            },
            getCardColorKey: () => 'm',
        });
        const artifactUrls = await resolveFrameAssets(StandardFrame, {
            artSize: 'borderless',
            alias: 'Hangarback Walker',
            isArtifact: () => true,
            colorIdentity: {
                colors: [],
                isHybrid: () => false,
                isMulticolor: () => false,
                isLand: () => false,
                isArtifact: () => true,
                isColorless: () => true,
            },
            getCardColorKey: () => 'a',
        });

        for (const urls of [multiUrls, artifactUrls]) {
            expect(urls.some(u => u.includes('/mask/alias/'))).toBeFalse();
            expect(urls.some(u => u.includes('expanded_alias'))).toBeFalse();
        }
    });
});
