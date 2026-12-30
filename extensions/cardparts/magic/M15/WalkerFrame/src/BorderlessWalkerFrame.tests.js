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

describe('BorderlessWalkerFrame', () => {
    let previousGame;
    let BorderlessWalkerFrame;
    let DarkWalkerFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: { colorFor: () => '#000000' },
            customManaSymbols: { customColor: () => null },
        };
        const module = await import('./BorderlessWalkerFrame.js');
        BorderlessWalkerFrame = module.default;
        ({ default: DarkWalkerFrame } = await import('./DarkWalkerFrame.js'));
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('matches only its own frame or art size', () => {
        const dark = makeCard({ frame: 'dark', artSize: 'normal' });
        const normal = makeCard({ artSize: 'normal' });
        expect(BorderlessWalkerFrame.matches(makeCard())).toBeTrue();
        expect(BorderlessWalkerFrame.matches(normal)).toBeFalse();
        expect(DarkWalkerFrame.matches(dark)).toBeTrue();
        expect(DarkWalkerFrame.matches(makeCard())).toBeFalse();
        expect(new DarkWalkerFrame(dark, makeContext([])).artSize).toBe('borderless');
    });

    it('draws the panels in the size of the box and shape of the stamp', async () => {
        const plain = await resolveFrame(BorderlessWalkerFrame, {});
        expect(plain.has('/frame/normal/standard/u.webp')).toBeTrue();
        expect(plain.has('/box/light/normal/standard.webp')).toBeTrue();
        expect(plain.has('/mask/border/borderless.webp')).toBeTrue();
        const tall = await resolveFrame(BorderlessWalkerFrame, {
            isTall: () => true,
            resolvedStamp: { backing: 'triangle' },
        });
        expect(tall.has('/frame/tall/triangle/u.webp')).toBeTrue();
        expect(tall.has('/type/front/tall/u.webp')).toBeTrue();
        expect(tall.has('/mask/border/triangle.webp')).toBeTrue();
    });

    it('keeps the pinline split and the bars gold with two colors', async () => {
        const { has } = await resolveFrame(BorderlessWalkerFrame, {
            colorIdentity: makeColors('bg'),
            getCardColorKey: () => 'm',
        });
        for (const path of [
            '/frame/normal/standard/b.webp',
            '/frame/normal/standard/g.webp',
            '/name line/flat/b.webp',
            '/name/front/flat/m.webp',
            '/type/front/normal/m.webp',
            '/mask/split/horizontal.webp',
        ]) expect(has(path)).withContext(path).toBeTrue();
    });

    it('gives hybrid cards colorless bars', async () => {
        const { has } = await resolveFrame(BorderlessWalkerFrame, {
            colorIdentity: makeColors('wu', true),
            getCardColorKey: () => 'm',
        });
        expect(has('/name/front/flat/c.webp')).toBeTrue();
        expect(has('/type/front/normal/c.webp')).toBeTrue();
    });

    it('draws a notch and a round symbol end on transforming fronts', async () => {
        const { has, ids } = await resolveFrame(BorderlessWalkerFrame, {
            faceSymbol: 'front_triangle',
            hasFaceSymbol: () => true,
            isFrontDFC: () => true,
            isTransform: () => true,
            resolvedStamp: { backing: 'round' },
        });
        expect(has('/frame/normal/round_notched/u.webp')).toBeTrue();
        expect(has('/mask/border/round_notched.webp')).toBeTrue();
        expect(has('/name line/circle/u.webp')).toBeTrue();
        expect(ids).toContain('name-circle');
    });

    it('uses dark bars and the symbol position of the back face', async () => {
        const back = { hasFaceSymbol: () => true, isBackDFC: () => true };
        const transformed = await resolveFrame(BorderlessWalkerFrame, {
            ...back, faceSymbol: 'back_triangle'
        });
        expect(transformed.has('/name/back/circle_right/u.webp')).toBeTrue();
        expect(transformed.has('/type/back/normal/u.webp')).toBeTrue();
        expect(transformed.ids).toContain('name-circle-right');
        const modal = await resolveFrame(BorderlessWalkerFrame, {
            ...back, faceSymbol: 'modal_back/red'
        });
        expect(modal.has('/name/back/eye/u.webp')).toBeTrue();
    });

    it('keeps the bars of the dark text box neutral for every color', async () => {
        const { has, ids } = await resolveFrame(DarkWalkerFrame, {});
        for (const path of [
            '/frame/normal/standard/u.webp',
            '/name/dark/flat/c.webp',
            '/type/dark/normal/c.webp',
            '/box/dark/normal/standard.webp',
            '/stripe/dark/base.webp',
        ]) expect(has(path)).withContext(path).toBeTrue();
        expect(ids).toContain('dark');
    });
});
