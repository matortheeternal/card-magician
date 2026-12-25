import ClearFrame from './ClearFrame.js';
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
});
