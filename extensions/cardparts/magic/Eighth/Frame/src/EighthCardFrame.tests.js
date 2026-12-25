import ClearFrame from './ClearFrame.js';
import DKAFrame from './DKAFrame.js';
import PlaneshiftedFrame from './PlaneshiftedFrame.js';
import PromoFrame from './PromoFrame.js';
import StandardFrame from './StandardFrame.js';

const FILE_EXTENSION = /\.[^./]+$/;

function makeContext(urls) {
    const record = (...images) => {
        urls.push(...images.filter(image => typeof image === 'string'));
        return { publish: async () => '' };
    };
    return {
        maskImage: record,
        maskColor: record,
        maskedBlend: record,
        linearBlend: (first, second) => record(first, second),
    };
}

function makeCard({
    colors = [],
    hybrid = false,
    land = false,
    artifact = false,
    ...fields
} = {}) {
    const singleKey = colors[0] || (artifact ? 'a' : 'c');
    return {
        nyxStyle: 'disabled',
        resolved: { borderColor: 'black' },
        colorIdentity: {
            colors: colors.map(char => ({ char })),
            isHybrid: () => hybrid,
            isMulticolor: () => colors.length > 1,
            isLand: () => land,
            isArtifact: () => artifact,
            isColorless: () => !colors.length,
        },
        getCardColorKey: () => (colors.length > 1 ? 'm' : singleKey),
        isLand: () => land,
        isArtifact: () => artifact,
        ...fields,
    };
}

function backgroundUrl({ style }) {
    return style.backgroundImage?.slice(5, -2);
}

function assetName(url) {
    return url.split('/assets/')[1].replace(FILE_EXTENSION, '');
}

async function resolveAssets(FrameClass, group, fields) {
    const urls = [];
    const card = makeCard(fields);
    const frame = new FrameClass(card, makeContext(urls));
    const backgrounds = await frame.buildBackgrounds(group, card);
    urls.push(...backgrounds.map(backgroundUrl));
    return urls.filter(url => url?.includes('/assets/')).map(assetName);
}

async function footerColor(FrameClass, fields) {
    const frame = new FrameClass(makeCard(fields), makeContext([]));
    const { style } = await frame.resolveFooterColor();
    return style['--footer-color'];
}

async function levelAssets(fields) {
    const frame = new StandardFrame(makeCard(fields), makeContext([]));
    const levels = await frame.resolveLevels(makeCard(fields));
    return levels && Object.entries(levels.style)
        .map(([name, url]) => [name, assetName(url.slice(5, -2))]);
}

describe('EighthCardFrame', () => {
    let previousGame;

    beforeEach(() => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: { colorFor: () => '#000000' },
            customManaSymbols: { customColor: () => null },
        };
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('draws the bars of hybrid cards in the land color', async () => {
        const urls = await resolveAssets(StandardFrame, 'frame', {
            colors: ['g', 'w'],
            hybrid: true,
        });

        expect(urls).toContain('frame/standard/cl');
        expect(urls).toContain('mask/standard/blend_hybrid');
    });

    it('uses the artifact frame for colorless spells', async () => {
        const urls = await resolveAssets(StandardFrame, 'frame');

        expect(urls).toContain('frame/standard/a');
    });

    it('uses the see-through artwork for the clear frame', async () => {
        const urls = await resolveAssets(ClearFrame, 'frame', { colors: ['r'] });

        expect(urls).toContain('frame/standard/x');
        expect(urls).not.toContain('frame/standard/r');
    });

    it('draws a gray star field on colored artifacts', async () => {
        const urls = await resolveAssets(StandardFrame, 'frame', {
            colors: ['u'],
            artifact: true,
            nyxStyle: 'standard',
        });

        expect(urls).toContain('element/nyx/standard/a');
    });

    it('prints the footer in white only on dark frames', async () => {
        const colors = await Promise.all([
            footerColor(StandardFrame, { colors: ['b'] }),
            footerColor(StandardFrame, { land: true }),
            footerColor(ClearFrame),
            footerColor(StandardFrame, { colors: ['g'] }),
            footerColor(StandardFrame, { colors: ['b'], artifact: true }),
        ]);

        expect(colors).toEqual(['white', 'white', 'white', 'black', 'black']);
    });

    it('draws the ring and the point on the front of a transforming card', async () => {
        const urls = await resolveAssets(StandardFrame, 'frame', {
            colors: ['r', 'g'],
            isFrontDFC: () => true,
            isTransform: () => true,
        });

        expect(urls).toContain('frame/notched/r');
        expect(urls).toContain('mask/notched/blend_multicolor');
        expect(urls).toContain('mask/border/standard');
    });

    it('draws only the ring on the front of other double-faced cards', async () => {
        const urls = await resolveAssets(StandardFrame, 'frame', {
            colors: ['r'],
            isFrontDFC: () => true,
            isTransform: () => false,
        });

        expect(urls).toContain('frame/front/r');
    });

    it('uses the dark frame and power box on back faces', async () => {
        const fields = { colors: ['u'], isBackDFC: () => true };
        const frame = await resolveAssets(StandardFrame, 'frame', fields);
        const style = await new StandardFrame(makeCard(fields), makeContext([]))
            .resolvePt(makeCard(fields));

        expect(frame).toContain('frame/back/u');
        expect(style.style['--pt-background']).toContain('element/pt/back/u');
    });

    it('keeps the star field out of the ring', async () => {
        const urls = await resolveAssets(StandardFrame, 'frame', {
            colors: ['w'],
            nyxStyle: 'standard',
            isBackDFC: () => true,
        });

        expect(urls).toContain('mask/back/frame');
    });

    it('darkens the bands of a leveler with each level', async () => {
        const assets = await levelAssets({ colors: ['r'], hasLevels: () => true });

        expect(assets).toContain(['--level-1-bg', 'element/band/level_1/r']);
        expect(assets).toContain(['--level-2-arrow', 'element/arrow/level_2/r']);
        expect(assets).toContain(['--level-3-pt', 'element/pt/level_2/r']);
    });

    it('sets no level artwork on cards without levels', async () => {
        const assets = await levelAssets({ hasLevels: () => false });

        expect(assets).toBeUndefined();
    });

    it('uses the colorshifted artwork for planeshifted cards', async () => {
        const fields = { frame: 'planeshifted', colors: ['g'] };
        const urls = await resolveAssets(PlaneshiftedFrame, 'frame', fields);
        const { style } = await new PlaneshiftedFrame(makeCard(fields), makeContext([]))
            .resolvePt(makeCard(fields));

        expect(urls).toContain('frame/planeshifted/g');
        expect(style['--pt-background']).toContain('element/pt/planeshifted/g');
    });

    it('leaves cards without colorshifted artwork to the standard frame', () => {
        const matches = fields =>
            PlaneshiftedFrame.matches(makeCard({ frame: 'planeshifted', ...fields }));

        expect(matches({ colors: ['w'] })).toBeTrue();
        expect(matches({ artifact: true })).toBeTrue();
        expect(matches({ colors: ['w', 'u'] })).toBeFalse();
        expect(matches({ colors: ['w'], land: true })).toBeFalse();
        expect(matches({})).toBeFalse();
        expect(matches({ colors: ['w'], isBackDFC: () => true })).toBeFalse();
    });

    it('draws the miracle rays only when they are turned on', async () => {
        const card = { colors: ['u'] };
        const without = await resolveAssets(StandardFrame, 'frame', card);
        const withRays = await resolveAssets(StandardFrame, 'frame', {
            ...card,
            miracleStyle: 'standard',
        });

        expect(without).not.toContain('element/miracle/standard/u');
        expect(withRays).toContain('element/miracle/standard/u');
    });

    it('keeps the miracle rays out of the ring', async () => {
        const urls = await resolveAssets(StandardFrame, 'frame', {
            colors: ['u'],
            miracleStyle: 'standard',
            isBackDFC: () => true,
        });

        expect(urls).toContain('element/miracle/back/u');
        expect(urls).toContain('mask/miracle/ring');
    });

    it('draws the tombstone, except where the ring sits', async () => {
        const card = { colors: ['b'], tombstone: true };
        const plain = await resolveAssets(StandardFrame, 'frame', card);
        const transforming = await resolveAssets(StandardFrame, 'frame', {
            ...card,
            isBackDFC: () => true,
        });

        expect(plain).toContain('element/tombstone');
        expect(transforming).not.toContain('element/tombstone');
    });

    it('cuts the boxes out of the promo frame', async () => {
        const urls = await resolveAssets(PromoFrame, 'frame', { colors: ['w'] });

        expect(urls).toContain('frame/standard/w');
        expect(urls).toContain('mask/promo/frame');
        expect(urls).toContain('mask/promo/sides');
        expect(urls).toContain('element/promo/outline');
    });

    it('lowers the type bar of DKA cards together with its stars', async () => {
        const urls = await resolveAssets(DKAFrame, 'frame', {
            colors: ['u'],
            nyxStyle: 'standard',
        });

        expect(urls).toContain('mask/dka/type_bar');
        expect(urls).toContain('mask/dka/nyx_type_bar');
        expect(urls).toContain('element/dka/film');
    });

    it('uses full-art frames only on cards with one text box and one face', () => {
        const matches = (FrameClass, fields) =>
            FrameClass.matches(makeCard(fields));

        expect(matches(DKAFrame, { frame: 'dka' })).toBeTrue();
        expect(matches(DKAFrame, { frame: 'dka', hasLevels: () => true })).toBeFalse();
        expect(matches(PromoFrame, { frame: 'promo' })).toBeTrue();
        expect(matches(PromoFrame, { frame: 'promo', isFrontDFC: () => true }))
            .toBeFalse();
    });
});
