function makeContext(urls) {
    const publish = image => ({ publish: async () => image });
    const record = (...values) => {
        urls.push(...values.filter(value => typeof value === 'string'));
        return publish(values[0]);
    };
    return { maskColor: mask => record(mask), maskedBlend: record, linearBlend: record };
}

function makeColors(chars, isHybrid = false) {
    return {
        colors: [...chars].map(char => ({ char })),
        isLand: () => false,
        isArtifact: () => false,
        isHybrid: () => isHybrid,
        isMulticolor: () => chars.length > 1 && !isHybrid,
    };
}

function makeCard(overrides = {}) {
    return {
        frame: 'etched',
        resolved: { borderColor: 'black' },
        resolvedStamp: null,
        colorIdentity: makeColors('u'),
        getCardColorKey: () => 'u',
        hasFaceSymbol: () => false,
        isDFC: () => false,
        isTall: () => false,
        ...overrides,
    };
}

async function resolveFrame(FrameClass, overrides) {
    const urls = [];
    const card = makeCard(overrides);
    const frame = new FrameClass(card, makeContext(urls));
    const backgrounds = await frame.buildBackgrounds('frame', card);
    const [{ style }] = await frame.buildBackgrounds('vars', card);
    const images = backgrounds.map(background => background.style.backgroundImage);
    const all = [...urls, ...images, ...Object.values(style)];
    const has = path => all.some(url => decodeURIComponent(url).includes(path));
    return { frame, has, ids: backgrounds.map(({ id }) => id) };
}

describe('EtchedWalkerFrame', () => {
    let previousGame;
    let EtchedWalkerFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: { colorFor: () => '#000000' },
            customManaSymbols: { customColor: () => null },
        };
        ({ default: EtchedWalkerFrame } = await import('./EtchedWalkerFrame.js'));
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('matches etched planeswalkers with one face', () => {
        const matches = overrides => EtchedWalkerFrame.matches(makeCard(overrides));
        expect(matches({})).toBeTrue();
        expect(matches({ frame: 'standard' })).toBeFalse();
        expect(matches({ isDFC: () => true })).toBeFalse();
        expect(matches({ hasFaceSymbol: () => true })).toBeFalse();
    });

    it('draws frame and border for box height and stamp', async () => {
        const plain = await resolveFrame(EtchedWalkerFrame, {});
        expect(plain.has('/etched/frame/normal/standard/u.webp')).toBeTrue();
        expect(plain.has('/etched/mask/border/standard.webp')).toBeTrue();
        expect(plain.ids).toEqual(['border', 'etched']);
        const tall = await resolveFrame(EtchedWalkerFrame, {
            isTall: () => true,
            resolvedStamp: { backing: 'round' },
        });
        expect(tall.has('/etched/frame/tall/round/u.webp')).toBeTrue();
        expect(tall.has('/etched/mask/border/round.webp')).toBeTrue();
        const heights = [tall, plain].map(({ frame }) => frame.artDimensions.height);
        expect(heights[0]).toBeLessThan(heights[1]);
    });

    it('splits only the outline between two colors', async () => {
        const { has } = await resolveFrame(EtchedWalkerFrame, {
            colorIdentity: makeColors('bg'),
            getCardColorKey: () => 'm',
        });
        for (const path of ['standard/b.webp', 'standard/g.webp', 'standard/m.webp',
                            '/mask/normal/blend_multicolor_standard.webp'])
            expect(has(path)).withContext(path).toBeTrue();
    });

    it('gives hybrid cards colorless bars and text box', async () => {
        const { has } = await resolveFrame(EtchedWalkerFrame, {
            colorIdentity: makeColors('wu', true),
            getCardColorKey: () => 'm',
        });
        expect(has('standard/c.webp')).toBeTrue();
        expect(has('/mask/normal/blend_hybrid_standard.webp')).toBeTrue();
    });

    it('gives artifacts a grey outline', async () => {
        const { has } = await resolveFrame(EtchedWalkerFrame, { isArtifact: () => true });
        expect(has('standard/u.webp')).toBeTrue();
        expect(has('standard/a.webp')).toBeTrue();
        expect(has('/mask/normal/blend_artifact_standard.webp')).toBeTrue();
    });
});
