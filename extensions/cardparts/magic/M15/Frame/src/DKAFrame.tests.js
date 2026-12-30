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
        frame: 'dka',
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

describe('DKAFrame', () => {
    let previousGame;
    let DKAFrame;

    beforeEach(async () => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: { colorFor: () => '#000000' },
            customManaSymbols: { customColor: () => null },
            ManaScribe: { ManaCost: {} },
            textStructures: { matchStatBox: () => null },
        };
        ({ default: DKAFrame } = await import('./DKAFrame.js'));
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('matches standard dka cards and rejects unsupported layouts', () => {
        expect(DKAFrame.matches(makeCard())).toBeTrue();
        expect(DKAFrame.matches(makeCard({ frame: 'standard' }))).toBeFalse();
        expect(DKAFrame.matches(makeCard({ isStation: () => true }))).toBeFalse();
        expect(DKAFrame.matches(makeCard({ hasLevels: () => true }))).toBeFalse();
        expect(DKAFrame.matches(makeCard({ mutateStyle: 'standard' }))).toBeFalse();
        expect(DKAFrame.matches(makeCard({ artSize: 'mutate' }))).toBeFalse();
        expect(DKAFrame.matches(makeCard({ artSize: 'pumaMutate' }))).toBeFalse();
        expect(DKAFrame.matches(makeCard({ artSize: 'spacecraft' }))).toBeFalse();
        window.activeGame.textStructures.matchStatBox = () => ({ groups: {} });
        const prototypeCard = makeCard({ rulesText: 'Prototype {1}{W} — 2/2' });
        expect(DKAFrame.matches(prototypeCard)).toBeFalse();
        expect(DKAFrame.matches(makeCard({
            rulesText: 'Prototype {1}{W} — 2/2', textStructure: 'none'
        }))).toBeTrue();
        expect(DKAFrame.matches(makeCard({ textStructure: 'leveler' }))).toBeFalse();
    });

    it('composes standard DKA layers from HD standard frames and masks', async () => {
        const { urls, backgrounds } = await resolveFrameAssets(DKAFrame, {});
        const ids = backgrounds.map(bg => bg.id);

        expect(ids).toContain('dka-tint');
        expect(ids).toContain('dka');
        expect(ids).toContain('dka-sides');
        expect(ids).toContain('dka-typebar');
        expect(urls.some(u => u.endsWith('/frame/standard/u.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/mask/dka/frame.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/mask/dka/sides.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/mask/dka/typebar.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/element/dka/tint.webp'))).toBeTrue();
    });

    it('uses expanded masks for frameless and borderless', async () => {
        const borderless = await resolveFrameAssets(DKAFrame, { artSize: 'borderless' });
        const hasExpandedFrame = borderless.urls.some(
            u => u.endsWith('/mask/dka/frame_expanded.webp')
        );
        const hasExpandedBar = borderless.urls.some(
            u => u.endsWith('/mask/dka/typebar_expanded.webp')
        );
        expect(hasExpandedFrame).toBeTrue();
        expect(hasExpandedBar).toBeTrue();
        expect(borderless.backgrounds.some(bg => bg.id === 'dka-sides')).toBeFalse();
    });

    it('supports side blend (puma) with lowered puma type bar', async () => {
        const puma = await resolveFrameAssets(DKAFrame, {
            artSize: 'puma',
            nyxStyle: 'standard',
        });
        expect(puma.frame.artSize).toBe('puma');
        expect(puma.urls.some(u => u.endsWith('/mask/dka/frame_puma.webp'))).toBeTrue();
        expect(puma.urls.some(u => u.endsWith('/mask/dka/typebar_puma.webp'))).toBeTrue();
        expect(puma.urls.some(u => u.endsWith('/mask/border/puma.webp'))).toBeTrue();
        expect(puma.urls.some(u => u.endsWith('/mask/trim/puma.webp'))).toBeTrue();
        expect(puma.backgrounds.some(bg => bg.id === 'dka-sides')).toBeFalse();
        expect(puma.backgrounds.some(bg => bg.id === 'nyx-trim-sides')).toBeFalse();
        const typeBar = puma.backgrounds.find(bg => bg.id === 'puma-type-bar');
        expect(typeBar?.style.backgroundPosition).toBe('0 30px');
    });

    it('supports top blend (clearTops) with DKA clear-top masks', async () => {
        const clearTops = await resolveFrameAssets(DKAFrame, {
            artSize: 'clearTops',
            nyxStyle: 'standard',
        });
        expect(clearTops.frame.artSize).toBe('clearTops');
        expect(clearTops.backgrounds.some(bg => bg.id === 'clear-tops')).toBeTrue();
        expect(clearTops.urls.some(u => u.endsWith('/clear_tops_dka.webp'))).toBeTrue();
        expect(clearTops.urls.some(u => u.endsWith('/clear_tops_dka2.webp'))).toBeTrue();
        const clearMask = '/mask/frame/clear_tops.webp';
        expect(clearTops.urls.some(u => u.endsWith(clearMask))).toBeTrue();

        const back = await resolveFrameAssets(DKAFrame, {
            artSize: 'clearTops',
            isBackDFC: () => true,
        });
        expect(back.urls.some(u => u.endsWith('/frame/back/x.webp'))).toBeTrue();
    });

    it('uses split nyx trim masks and unmasked stamp notch fill', async () => {
        const { urls, backgrounds } = await resolveFrameAssets(DKAFrame, {
            nyxStyle: 'standard',
            resolvedStamp: { backing: 'round' },
        });

        expect(backgrounds.some(bg => bg.id === 'nyx-trim')).toBeTrue();
        expect(backgrounds.some(bg => bg.id === 'nyx-trim-sides')).toBeTrue();
        expect(urls.some(u => u.endsWith('/mask/dka/nyx_trim.webp'))).toBeTrue();
        expect(urls.some(u => u.endsWith('/mask/dka/nyx_trim_sides.webp'))).toBeTrue();
        const hasFill = urls.some(
            u => decodeURIComponent(u).endsWith('/element/stamp notch/round/fill.png')
        );
        expect(hasFill).toBeTrue();
    });
});
