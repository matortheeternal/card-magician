import MysteryBoosterFrame from './MysteryBoosterFrame.js';
import FutureSightFrame from './FutureSightFrame.js';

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

function cardColorKey({ colors, artifact, anyColor, land, isMulti }) {
    if (anyColor && land) return 'm';
    if (isMulti) return 'm';
    return colors[0] || (artifact ? 'a' : 'c');
}

function makeCard({
    colors = [], land = false, artifact = false,
    hybrid = false, anyColor = false, ...fields
} = {}) {
    const isMulti = !hybrid && colors.length > 1;
    const key = cardColorKey({ colors, artifact, anyColor, land, isMulti });
    return {
        superType: '',
        multicolorGradient: 'trim',
        artifactGradient: 'trim',
        hybridStyle: 'horizontal',
        hybridBlendStyle: 'default',
        resolved: { borderColor: 'black' },
        colorIdentity: {
            colors: colors.map(char => ({ char })),
            isHybrid: () => hybrid,
            isMulticolor: () => isMulti,
            isLand: () => land,
            isArtifact: () => artifact,
            isColorless: () => !colors.length && !anyColor,
            hasAnyColorSource: () => anyColor,
        },
        getCardColorKey: () => key,
        isLand: () => land,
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

describe('FutureCardFrame', () => {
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

    it('uses the Future Sight frame only when it is chosen', () => {
        expect(FutureSightFrame.matches({ frame: 'future' })).toBeTrue();
        expect(FutureSightFrame.matches({ frame: 'mystery' })).toBeFalse();
        expect(MysteryBoosterFrame.matches({ frame: 'mystery' })).toBeTrue();
    });

    it('takes artwork from the folder of the chosen look', async () => {
        expect(await resolveFrame(MysteryBoosterFrame, { colors: ['r'] }))
            .toContain('mystery/frame/r');
        expect(await resolveFrame(FutureSightFrame, { colors: ['r'] }))
            .toContain('future/frame/r');
    });

    it('uses gray hybrid bars on hybrid spells', async () => {
        const assets = await resolveFrame(MysteryBoosterFrame, {
            colors: ['b', 'g'], hybrid: true
        });
        expect(assets).toContain('mystery/frame/h');
        expect(assets).toContain('mask/frame/blend_hybrid');
    });

    it('splits two-color lands with outline matching the left color', async () => {
        const gwAssets = await resolveFrame(MysteryBoosterFrame, {
            colors: ['w', 'g'], land: true
        });
        expect(gwAssets).toContain('mystery/frame/dual/g');
        expect(gwAssets).toContain('mystery/frame/dual/light/w');
        expect(gwAssets).not.toContain('mask/frame/blend_hybrid');

        const wuAssets = await resolveFrame(MysteryBoosterFrame, {
            colors: ['w', 'u'], land: true
        });
        expect(wuAssets).toContain('mystery/frame/dual/w');
        expect(wuAssets).toContain('mystery/frame/dual/dark/u');
    });

    it('selects printed title, text, and footer tones across variants', () => {
        const blueArtifact = new MysteryBoosterFrame(
            makeCard({ colors: ['u'], artifact: true }), {}
        );
        expect(blueArtifact.titleTone).toBe('white');
        expect(blueArtifact.footerTone).toBe('black');

        const darkDualLand = new MysteryBoosterFrame(
            makeCard({ colors: ['b', 'r'], land: true }), {}
        );
        expect(darkDualLand.titleTone).toBe('black');
        expect(darkDualLand.textTone).toBe('white');
        expect(darkDualLand.footerTone).toBe('white');

        const whiteDualLand = new MysteryBoosterFrame(
            makeCard({ colors: ['w', 'g'], land: true }), {}
        );
        expect(whiteDualLand.textTone).toBe('black');

        const hybridSpell = new MysteryBoosterFrame(
            makeCard({ colors: ['b', 'g'], hybrid: true }), {}
        );
        expect(hybridSpell.titleTone).toBe('black');
        expect(hybridSpell.footerTone).toBe('white');
        expect(hybridSpell.iconTone).toBe('white');
        expect(blueArtifact.iconTone).toBe('black');
        expect(darkDualLand.iconTone).toBe('white');
        expect(whiteDualLand.iconTone).toBe('white');
    });

    it('gives generic mana the rim of the left color, or gold from three colors', () => {
        const rim = fields => new MysteryBoosterFrame(makeCard(fields), {}).buttonKey;
        expect(rim({ colors: ['b'] })).toBe('b');
        expect(rim({ colors: ['b', 'g'], hybrid: true })).toBe('b');
        expect(rim({ colors: ['w', 'g'] })).toBe('g');
        expect(rim({ colors: ['w', 'u', 'b'] })).toBe('m');
        expect(rim({ artifact: true })).toBe('a');
    });
});
