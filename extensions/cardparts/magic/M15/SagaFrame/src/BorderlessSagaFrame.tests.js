function makeContext(urls) {
    const publish = image => ({ publish: async () => image });
    const record = (...values) => {
        urls.push(...values.filter(value => typeof value === 'string'));
        return publish(values[0]);
    };
    return { maskColor: mask => record(mask), maskedBlend: record };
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
        artSize: 'borderless',
        resolved: { borderColor: 'black' },
        resolvedStamp: null,
        colorIdentity: makeColors('u'),
        getCardColorKey: () => 'u',
        hasFaceSymbol: () => false,
        isBackDFC: () => false,
        isFrontDFC: () => false,
        isTransform: () => false,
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

describe('BorderlessSagaFrame', () => {
    let previousGame;
    let BorderlessSagaFrame;
    let BorderlessSagaCreatureFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: { colorFor: () => '#000000' },
            customManaSymbols: { customColor: () => null },
        };
        ({ default: BorderlessSagaFrame } = await import('./BorderlessSagaFrame.js'));
        ({ default: BorderlessSagaCreatureFrame } = await import(
            '../../SagaCreatureFrame/src/BorderlessSagaCreatureFrame.js'
        ));
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('matches only borderless art', () => {
        expect(BorderlessSagaFrame.matches(makeCard())).toBeTrue();
        const normal = makeCard({ artSize: 'normal' });
        expect(BorderlessSagaFrame.matches(normal)).toBeFalse();
    });

    it('leaves out the scrolls of ordinary frames', async () => {
        const { ids } = await resolveFrame(BorderlessSagaFrame);
        expect(ids).not.toContain('conspiracy-scrolls');
    });

    it('raises the border around a stamp', async () => {
        const resolvedStamp = { backing: 'round' };
        const { has } = await resolveFrame(BorderlessSagaFrame, { resolvedStamp });
        expect(has('borderless/mask/border/round.webp')).toBeTrue();
    });

    it('notches the column for the power and toughness of the back', async () => {
        const { has } = await resolveFrame(BorderlessSagaFrame, { showNotchPT: true });
        expect(has('borderless/frame/notched/u.webp')).toBeTrue();
    });

    it('gives saga creatures a pinline around their stamp', async () => {
        const resolvedStamp = { backing: 'triangle' };
        const { has } = await resolveFrame(
            BorderlessSagaCreatureFrame, { resolvedStamp }
        );
        expect(has('borderless/frame/triangle/u.webp')).toBeTrue();
    });
});
