import AlphaFrame from './AlphaFrame.js';
import FourthEditionFrame from './FourthEditionFrame.js';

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

function makeCard({ colors = [], land = false, artifact = false, ...fields } = {}) {
    const singleKey = colors[0] || (artifact ? 'a' : 'c');
    return {
        superType: '',
        landColoring: 'mana',
        dualLandBlend: 'alpha',
        multicolorGradient: 'none',
        artifactGradient: 'trim',
        resolved: { borderColor: 'black' },
        colorIdentity: {
            colors: colors.map(char => ({ char })),
            isHybrid: () => false,
            isMulticolor: () => colors.length > 1,
            isLand: () => land,
            isArtifact: () => artifact,
            isColorless: () => !colors.length,
        },
        getCardColorKey: () => (colors.length > 1 ? 'm' : singleKey),
        isLand: () => land,
        isBasicLand: () => false,
        isArtifact: () => artifact,
        ...fields,
    };
}

function assetName(url) {
    return url.split('/assets/')[1].replace(FILE_EXTENSION, '');
}

async function resolveFrame(FrameClass, fields) {
    const urls = [];
    const card = makeCard(fields);
    const frame = new FrameClass(card, makeContext(urls));
    const backgrounds = await frame.buildBackgrounds('frame', card);
    urls.push(...backgrounds.map(({ style }) => style.backgroundImage?.slice(5, -2)));
    return urls.filter(url => url?.includes('/assets/')).map(assetName);
}

describe('AlphaCardFrame', () => {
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

    it('uses the Fourth Edition frame only when it is chosen', () => {
        expect(FourthEditionFrame.matches({ frame: 'fourthEdition' })).toBeTrue();
        expect(FourthEditionFrame.matches({ frame: 'alpha' })).toBeFalse();
    });

    it('takes the artwork from the folder of the chosen look', async () => {
        expect(await resolveFrame(AlphaFrame, { colors: ['r'] }))
            .toContain('frame/alpha/r');
        expect(await resolveFrame(FourthEditionFrame, { colors: ['r'] }))
            .toContain('frame/fourth/r');
    });

    it('draws multicolor cards in plain gold by default', async () => {
        const assets = await resolveFrame(AlphaFrame, { colors: ['u', 'r'] });
        expect(assets).toContain('frame/alpha/m');
        expect(assets).not.toContain('frame/alpha/u');
    });

    it('starts the nested boxes of dual lands with the printed color', async () => {
        const assets = await resolveFrame(AlphaFrame, { colors: ['g', 'b'], land: true });
        const lands = assets.filter(name => name.endsWith('l'));
        expect(lands).toEqual(['frame/alpha/bl', 'frame/alpha/gl']);
        expect(assets).toContain('mask/alpha/blend_dual_crossed');
    });

    it('gives lines and outer ring the same color where print does', async () => {
        const assets = await resolveFrame(AlphaFrame, { colors: ['u', 'r'], land: true });
        expect(assets).toContain('mask/alpha/blend_dual_matching');
    });

    it('colors nonbasic lands by set when a set is chosen', async () => {
        const fields = { colors: ['r'], land: true, landColoring: 'homelands' };
        expect(await resolveFrame(FourthEditionFrame, fields))
            .toContain('frame/fourth/land/homelands');
    });

    it('keeps the mana color on basic lands when a set is chosen', async () => {
        const assets = await resolveFrame(FourthEditionFrame, {
            colors: ['r'], land: true, landColoring: 'homelands', isBasicLand: () => true
        });
        expect(assets).toContain('frame/fourth/rl');
    });

    it('does not treat Enchant Artifact as an artifact', async () => {
        const assets = await resolveFrame(AlphaFrame, {
            colors: ['u'], artifact: true, superType: 'Enchant Artifact'
        });
        expect(assets).toContain('frame/alpha/u');
        expect(assets).not.toContain('frame/alpha/a');
    });
});
