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
        ubStyle: 'standard',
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
        resolvedStamp: { backing: 'triangle' },
        colorIdentity: {
            colors: [{ char: 'g' }],
            isHybrid: () => false,
            isMulticolor: () => false,
            isLand: () => false,
            isArtifact: () => false,
            isColorless: () => false,
        },
        getCardColorKey: () => 'g',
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

const transformingFront = {
    faceSymbol: 'front_triangle',
    hasFaceSymbol: () => true,
    isDFC: () => true,
    isFrontDFC: () => true,
    isTransform: () => true,
};

const transformingBack = {
    faceSymbol: 'back_triangle',
    hasFaceSymbol: () => true,
    isDFC: () => true,
    isBackDFC: () => true,
    isTransform: () => true,
};

async function resolveFrameAssets(FrameClass, cardOverrides) {
    const urls = [];
    const card = makeCard(cardOverrides);
    const frame = new FrameClass(card, makeContext(urls));
    const backgrounds = await frame.buildBackgrounds('frame', card);
    for (const { style } of backgrounds) {
        const match = style.backgroundImage?.match(/url\(['"]([^'"]+)['"]\)/);
        if (match?.[1]) urls.push(match[1]);
    }
    return { urls, frame, card };
}

describe('UniversesBeyondFrame', () => {
    let previousGame;
    let UniversesBeyondFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: { colorFor: () => '#000000' },
            customManaSymbols: { customColor: () => null },
            ManaScribe: { ManaCost: {} },
            textStructures: { matchStatBox: () => null },
        };
        ({ default: UniversesBeyondFrame } = await import('./UniversesBeyondFrame.js'));
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('matches only when ubStyle is standard', () => {
        expect(UniversesBeyondFrame.matches({ ubStyle: 'standard' })).toBeTrue();
        expect(UniversesBeyondFrame.matches({ ubStyle: 'disabled' })).toBeFalse();
        expect(UniversesBeyondFrame.matches({ ubStyle: 'auto' })).toBeFalse();
    });

    it('draws a transforming front with the point and a left symbol', async () => {
        const { urls, frame } = await resolveFrameAssets(UniversesBeyondFrame, {
            crownStyle: 'standard',
            ...transformingFront,
        });

        expect(urls.some(u => u.endsWith('/frame/beyond_notched/g.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/element/node/beyond/g.png'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/mask/crown/beyond_symbol.webp'))).toBeTrue();
        expect(frame.nodeId).toBe('beyond-node');
    });

    it('draws a back with its own frame, PT box and a right symbol', async () => {
        const { urls, frame, card } = await resolveFrameAssets(UniversesBeyondFrame, {
            crownStyle: 'standard',
            ...transformingBack,
        });

        const node = '/element/node/beyond_right/g.png';
        const crownMask = '/mask/crown/beyond_right_symbol.webp';
        expect(urls.some(u => u.endsWith('/frame/beyond_back/g.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith(node))).toBeTrue();
        expect(urls.some(u => u.endsWith(crownMask))).toBeTrue();
        expect(frame.nodeId).toBe('beyond-node-right');
        expect(frame.getPtPath(card)).toMatch(/\/element\/pt\/beyond_back\/g\.png$/);
    });

    it('leaves the ring out around pointed symbols', async () => {
        const { urls } = await resolveFrameAssets(UniversesBeyondFrame, {
            faceSymbol: 'modal_front/green',
            hasFaceSymbol: () => true,
        });

        const node = '/element/node/beyond_ringless/g.png';
        expect(urls.some(u => u.endsWith(node))).toBeTrue();
    });

    it('gives meld fronts the point', async () => {
        const { urls } = await resolveFrameAssets(UniversesBeyondFrame, {
            faceSymbol: 'meld',
            hasFaceSymbol: () => true,
        });

        expect(urls.some(u => u.endsWith('/frame/beyond_notched/g.webp'))).toBeTrue();
    });

    it('uses the starry crown for legendary enchantments', async () => {
        const { urls } = await resolveFrameAssets(UniversesBeyondFrame, {
            crownStyle: 'nyx',
        });
        const { urls: expandedUrls } = await resolveFrameAssets(UniversesBeyondFrame, {
            artSize: 'puma',
            crownStyle: 'nyx',
        });

        const expandedCrown = '/element/crown/beyond_borderless_nyx/g.webp';
        expect(urls.some(u => u.endsWith('/element/crown/beyond_nyx/g.webp'))).toBeTrue();
        expect(expandedUrls.some(u => u.endsWith(expandedCrown))).toBeTrue();
    });

    it('resolves UB frame, crown, PT, and triangle stamp notch assets', async () => {
        const { urls, frame, card } = await resolveFrameAssets(UniversesBeyondFrame, {
            crownStyle: 'standard',
        });

        expect(urls.some(u => u.endsWith('/frame/beyond/g.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/element/crown/beyond/g.webp'))).toBeTrue();
        const triNotch = '/element/stamp%20notch/triangle/beyond/g.png';
        const triMask = '/mask/stamp%20notch/triangle.webp';
        expect(urls.some(u => u.endsWith(triNotch))).toBeTrue();
        expect(urls.some(u => u.endsWith(triMask))).toBeTrue();
        expect(frame.getPtPath(card).endsWith('/element/pt/beyond/g.png')).toBeTrue();
    });

    it('uses borderless UB crown for expanded art with standard masks', async () => {
        const { urls } = await resolveFrameAssets(UniversesBeyondFrame, {
            artSize: 'puma',
            crownStyle: 'standard',
        });

        const borderlessCrown = '/element/crown/beyond_borderless/g.webp';
        expect(urls.some(u => u.endsWith('/frame/beyond/g.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/mask/frame/puma.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith(borderlessCrown))).toBeTrue();
    });

    it('uses UB vehicle PT for vehicles and spacecraft PT for stations', async () => {
        const { frame: vehicleFrame, card: vehicleCard } = await resolveFrameAssets(
            UniversesBeyondFrame,
            { vehicleStyle: 'standard' }
        );
        const vehiclePt = vehicleFrame.getPtPath(vehicleCard);
        expect(vehiclePt.endsWith('/element/pt/beyond/v.png')).toBeTrue();

        const { frame: stationFrame, card: stationCard } = await resolveFrameAssets(
            UniversesBeyondFrame,
            { artSize: 'spacecraft', isStation: () => true }
        );
        const stationPt = stationFrame.getPtPath(stationCard);
        expect(stationPt.endsWith('/element/pt/spacecraft/g.png')).toBeTrue();
    });

    it('resolves round stamp notch in beyond subfolder', async () => {
        const { urls } = await resolveFrameAssets(UniversesBeyondFrame, {
            resolvedStamp: { backing: 'round' },
        });

        const roundNotch = '/element/stamp%20notch/round/beyond/g.png';
        const roundMask = '/mask/stamp%20notch/round.webp';
        expect(urls.some(u => u.endsWith(roundNotch))).toBeTrue();
        expect(urls.some(u => u.endsWith(roundMask))).toBeTrue();
    });

    it('uses colorless UB node and crown with Top Blend on DFCs', async () => {
        const front = await resolveFrameAssets(UniversesBeyondFrame, {
            artSize: 'clearTops',
            crownStyle: 'standard',
            faceSymbol: 'front_triangle',
            hasFaceSymbol: () => true,
            isDFC: () => true,
            isFrontDFC: () => true,
            isTransform: () => true,
        });
        const beyondCrown = '/element/crown/beyond/c.webp';
        expect(front.urls.some(u => u.endsWith('/element/node/beyond/c.png'))).toBeTrue();
        expect(front.urls.some(u => u.endsWith(beyondCrown))).toBeTrue();

        const back = await resolveFrameAssets(UniversesBeyondFrame, {
            artSize: 'clearTops',
            crownStyle: 'standard',
            faceSymbol: 'back_triangle',
            hasFaceSymbol: () => true,
            isDFC: () => true,
            isBackDFC: () => true,
            isTransform: () => true,
        });
        const rightNode = '/element/node/beyond_right/c.png';
        expect(back.urls.some(u => u.endsWith(rightNode))).toBeTrue();
        expect(back.urls.some(u => u.endsWith('/frame/back/x.webp'))).toBeTrue();
    });
});
