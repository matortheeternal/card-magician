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

function hasAsset(urls, ending) {
    return urls.some(url => decodeURIComponent(url).endsWith(ending));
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
            textStructures: { matchStatBox: () => null },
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

    it('resolves clear top overlay and clear top elements for clearTops', async () => {
        const urls = await resolveFrameAssets(StandardFrame, {
            artSize: 'clearTops',
            crownStyle: 'standard',
            miracleStyle: 'standard',
            nyxStyle: 'standard',
            alias: 'Nickname',
            isDFC: () => true,
            isFrontDFC: () => true,
            isTransform: () => true,
            hasFaceSymbol: () => true,
            isMiracle: () => true,
        });

        expect(urls.some(u => u.endsWith('/mask/frame/clear_tops.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/mask/frame/clear_tops_inv.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/frame/notched/x.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/element/crown/standard/x.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/element/miracle/standard/x.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/mask/miracle/top.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/element/node/standard/x.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/element/alias/standard/x.webp'))).toBeTrue();
    });

    it('draws the clear version of each crown style for clearTops', async () => {
        const hasFaceSymbol = () => true;
        for (const [crownStyle, subfolder, overrides] of [
            ['standard', 'standard'],
            ['nyx', 'nyx'],
            ['companion', 'companion'],
            ['brawl', 'brawl'],
            ['brawl', 'brawl_with_face_symbol', { hasFaceSymbol }],
        ]) {
            const urls = await resolveFrameAssets(StandardFrame, {
                artSize: 'clearTops',
                crownStyle,
                ...overrides,
            });
            const crowns = urls.filter(u => u.includes('/element/crown/'));
            expect(crowns.length).toBeGreaterThan(0);
            const isClear = url => url.endsWith(`/crown/${subfolder}/x.webp`);
            expect(crowns.every(isClear)).toBeTrue();
        }
    });

    it('keeps frames intact across alternate frames with clearTops', async () => {
        const [
            { default: ClearFrame },
            { default: DevoidFrame },
            { default: InvertedFrame },
            { default: FNMPromoFrame },
            { default: PlaneshiftedFrame },
        ] = await Promise.all([
            import('./ClearFrame.js'),
            import('./DevoidFrame.js'),
            import('./InvertedFrame.js'),
            import('./FNMPromoFrame.js'),
            import('./PlaneshiftedFrame.js'),
        ]);

        const clearUrls = await resolveFrameAssets(ClearFrame, {
            frame: 'clear',
            artSize: 'clearTops',
        });
        expect(clearUrls.some(u => u.endsWith('/mask/frame/clear.webp'))).toBeTrue();
        expect(clearUrls.some(u => u.endsWith('/clear_tops.webp'))).toBeFalse();

        const devoidUrls = await resolveFrameAssets(DevoidFrame, {
            frame: 'devoid',
            artSize: 'clearTops',
            otherFrameOptions: { avoidCoveringDevoid: true },
        });
        expect(devoidUrls.some(u => u.endsWith('/mask/frame/clear.webp'))).toBeTrue();
        expect(devoidUrls.some(u => u.endsWith('/clear_tops.webp'))).toBeFalse();

        for (const [FrameClass, frameId] of [
            [InvertedFrame, 'inverted'],
            [FNMPromoFrame, 'fnm'],
            [PlaneshiftedFrame, 'planeshifted'],
        ]) {
            const urls = await resolveFrameAssets(FrameClass, {
                frame: frameId,
                artSize: 'clearTops',
                crownStyle: 'standard',
            });
            expect(urls.some(u => u.endsWith('/clear_tops.webp'))).toBeTrue();
            expect(urls.some(u => u.endsWith('/clear_tops_inv.webp'))).toBeTrue();
            expect(urls.some(u => u.endsWith('/frame/standard/x.webp'))).toBeTrue();
            expect(urls.some(u => u.endsWith('/crown/standard/x.webp'))).toBeTrue();
            expect(urls.some(u => u.endsWith('/crown_fnm.webp'))).toBeFalse();
        }
    });

    it('makes room for the point on transforming fronts that have one', async () => {
        const front = {
            isDFC: () => true,
            isFrontDFC: () => true,
            isTransform: () => true,
            isArtifact: () => true,
        };
        const { default: InvertedFrame } = await import('./InvertedFrame.js');
        const standardUrls = await resolveFrameAssets(StandardFrame, front);
        const invertedUrls = await resolveFrameAssets(InvertedFrame, front);
        const masks = ['/border cut/notched.webp', '/mask/notched/blend_artifact.webp'];
        for (const mask of masks) {
            expect(hasAsset(standardUrls, mask)).toBeTrue();
            expect(hasAsset(invertedUrls, mask)).toBeFalse();
        }
    });

    it('draws the spree corner where the name bar sits on the frame', async () => {
        const hasCorner = async overrides => {
            const card = { spreeStyle: 'standard', ...overrides };
            const urls = await resolveFrameAssets(StandardFrame, card);
            return hasAsset(urls, '/element/spree/w.webp');
        };
        expect(await hasCorner({})).toBeTrue();
        expect(await hasCorner({ artSize: 'puma' })).toBeTrue();
        expect(await hasCorner({ artSize: 'borderless' })).toBeFalse();
        expect(await hasCorner({ spreeStyle: 'disabled' })).toBeFalse();
    });
});
