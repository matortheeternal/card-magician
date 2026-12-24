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
        frame: 'etched',
        artSize: 'standard',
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

async function resolveAssets(EtchedFrame, overrides) {
    const urls = [];
    const card = makeCard(overrides);
    const frame = new EtchedFrame(card, makeContext(urls));
    const backgrounds = await frame.buildBackgrounds('frame', card);
    urls.push(...backgrounds.map(({ style }) => style.backgroundImage));
    return urls.map(url => decodeURIComponent(url));
}

function hasAsset(urls, path) {
    return urls.some(url => url.includes(path));
}

function colorIdentity(chars, overrides = {}) {
    return {
        ...makeCard().colorIdentity,
        colors: [...chars].map(char => ({ char })),
        isMulticolor: () => chars.length > 1,
        ...overrides,
    };
}

const twoColors = {
    colorIdentity: colorIdentity('gu'),
    getCardColorKey: () => 'm',
};

describe('EtchedFrame', () => {
    let previousGame;
    let EtchedFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: { colorFor: () => '#000000', options: [] },
            customManaSymbols: { customColor: () => null },
            ManaScribe: { ManaCost: {} },
            textStructures: { matchPrototype: () => null },
        };
        ({ default: EtchedFrame } = await import('./EtchedFrame.js'));
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    function makeFrame(overrides) {
        return new EtchedFrame(makeCard(overrides), makeContext([]));
    }

    it('matches its own look and rejects layouts it cannot draw', () => {
        expect(EtchedFrame.matches(makeCard())).toBeTrue();
        for (const card of [
            { frame: 'standard' },
            { isStation: () => true },
            { hasLevels: () => true },
            { mutateStyle: 'standard' },
        ]) expect(EtchedFrame.matches(makeCard(card))).toBeFalse();
    });

    it('has one art size', () => {
        for (const artSize of ['standard', 'borderless', 'puma', 'clearTops']) {
            const frame = makeFrame({ artSize });
            expect(frame.artSize).toBe('etched');
            expect(frame.artDimensions).toEqual({ width: 316, height: 231 });
        }
    });

    it('draws frame and border in the shape of the stamp', async () => {
        for (const [backing, shape] of [
            [undefined, 'standard'],
            ['round', 'round'],
            ['triangle', 'triangle'],
            ['acorn', 'standard'],
        ]) {
            const urls = await resolveAssets(EtchedFrame, { resolvedStamp: { backing } });
            expect(hasAsset(urls, `/frame/etched/${shape}/u.webp`)).toBeTrue();
            expect(hasAsset(urls, `/mask/border/etched_${shape}.webp`)).toBeTrue();
        }
    });

    it('has a Universes Beyond look', async () => {
        const urls = await resolveAssets(EtchedFrame, { ubStyle: 'standard' });
        expect(hasAsset(urls, '/frame/etched beyond/standard/u.webp')).toBeTrue();
        expect(makeFrame({ ubStyle: 'standard' }).ptSubfolder).toBe('etched_beyond');
    });

    it('cuts the frame under each crown', async () => {
        for (const [crownStyle, folder] of [
            ['standard', 'etched'],
            ['brawl', 'etched'],
            ['nyx', 'etched nyx'],
            ['companion', 'etched companion'],
        ]) {
            const urls = await resolveAssets(EtchedFrame, { crownStyle });
            expect(hasAsset(urls, `/element/crown/${folder}/u.webp`)).toBeTrue();
            expect(hasAsset(urls, '/mask/border/etched_standard_crown.webp')).toBeTrue();
            expect(hasAsset(urls, '/mask/frame/etched_crown.webp')).toBeTrue();
        }
        const uncrowned = await resolveAssets(EtchedFrame, {});
        expect(hasAsset(uncrowned, '/mask/frame/etched_crown.webp')).toBeFalse();
    });

    it('draws gold bars on two colors and grey outlines on artifacts', async () => {
        const urls = await resolveAssets(EtchedFrame, {
            ...twoColors,
            isArtifact: () => true,
            crownStyle: 'standard',
            resolvedStamp: { backing: 'round' },
        });
        for (const path of [
            '/frame/etched/round/g.webp',
            '/frame/etched/round/u.webp',
            '/frame/etched/round/m.webp',
            '/frame/etched/round/a.webp',
            '/mask/etched/blend_multicolor.webp',
            '/mask/etched/blend_artifact_round.webp',
            '/mask/etched outline/blend_artifact.webp',
        ]) expect(hasAsset(urls, path)).withContext(path).toBeTrue();
    });

    it('draws silver bars on lands with one or two colors', async () => {
        const isLand = () => true;
        for (const card of [{ isLand }, { ...twoColors, isLand }]) {
            const urls = await resolveAssets(EtchedFrame, card);
            expect(hasAsset(urls, '/frame/etched/standard/c.webp')).toBeTrue();
            expect(hasAsset(urls, '/mask/etched/blend_hybrid.webp')).toBeTrue();
        }
    });

    it('uses land colors only on lands without colors', async () => {
        const land = { isLand: () => true, snowStyle: 'standard' };
        const colored = await resolveAssets(EtchedFrame, land);
        expect(hasAsset(colored, '/element/snow etched/u.webp')).toBeTrue();
        const colorless = await resolveAssets(EtchedFrame, {
            ...land,
            colorIdentity: colorIdentity(''),
            getCardColorKey: () => 'c',
        });
        expect(hasAsset(colorless, '/frame/etched/standard/cl.webp')).toBeTrue();
        expect(hasAsset(colorless, '/element/snow etched/cl.webp')).toBeTrue();
    });

    it('has one starfield for every nyx style', async () => {
        for (const nyxStyle of ['standard', 'star']) {
            const urls = await resolveAssets(EtchedFrame, { nyxStyle });
            expect(hasAsset(urls, '/element/nyx/etched/u.webp')).toBeTrue();
        }
    });

    it('chooses the power box by color, artifact and vehicle', () => {
        const isArtifact = () => true;
        for (const [overrides, key] of [
            [{}, 'u'],
            [{ isArtifact }, 'a'],
            [{ ...twoColors, isArtifact }, 'm'],
            [{ colorIdentity: colorIdentity('gu', { isHybrid: () => true }) }, 'c'],
        ]) {
            const frame = makeFrame(overrides);
            expect(frame.getPtKey(frame.card)).toBe(key);
        }
        const vehicle = makeFrame({ vehicleStyle: 'standard' });
        expect(vehicle.getPtPath(vehicle.card)).toMatch(/\/pt\/etched\/v\.png$/);
    });

    it('gives only enchantment creatures an automatic starfield', async () => {
        const { default: makeOptions } = await import('./options.js');
        const nyx = makeOptions().find(({ id }) => id === 'nyxStyle').options[0];
        const enchantment = makeCard({ isEnchantment: () => true });
        const creature = { ...enchantment, isCreature: () => true };
        expect(nyx.compute(enchantment)).toBe('disabled');
        expect(nyx.compute(creature)).toBe('standard');
        expect(nyx.compute({ ...enchantment, frame: 'standard' })).toBe('standard');
    });
});
