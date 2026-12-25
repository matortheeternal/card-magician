import WalkerFrame from './WalkerFrame.js';
import BlackPromoFrame from './BlackPromoFrame.js';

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

async function resolveAssets(FrameClass, fields) {
    const urls = [];
    const card = makeCard(fields);
    const frame = new FrameClass(card, makeContext(urls));
    const backgrounds = await frame.buildBackgrounds('frame', card);
    urls.push(...backgrounds.map(backgroundUrl));
    return urls.filter(url => url?.includes('/assets/')).map(assetName);
}

async function footerColor(borderColor) {
    const card = makeCard({ resolved: { borderColor } });
    const frame = new WalkerFrame(card, makeContext([]));
    const { style } = await frame.resolveFooterColor();
    return style['--footer-color'];
}

describe('Eighth WalkerFrame', () => {
    let previousGame;

    beforeEach(() => {
        previousGame = window.activeGame;
        window.activeGame = {
            borderColors: {
                colorFor: () => '#000000',
                isLight: color => color === 'white',
            },
            customManaSymbols: { customColor: () => null },
        };
    });

    afterEach(() => {
        window.activeGame = previousGame;
    });

    it('uses the see-through colorless frame for colorless planeswalkers', async () => {
        expect(await resolveAssets(WalkerFrame)).toContain('frame/standard/normal/c');
    });

    it('uses the tall artwork when the card asks for it', async () => {
        const assets = await resolveAssets(WalkerFrame, {
            colors: ['u'],
            isTall: () => true,
        });

        expect(assets).toContain('frame/standard/tall/u');
    });

    it('draws hybrid bars in the land color', async () => {
        const assets = await resolveAssets(WalkerFrame, {
            colors: ['g', 'u'],
            hybrid: true,
        });

        expect(assets).toContain('frame/standard/normal/cl');
        expect(assets).toContain('mask/standard/normal/blend_hybrid');
    });

    it('draws land sides on colored lands', async () => {
        const assets = await resolveAssets(WalkerFrame, { colors: ['b'], land: true });

        expect(assets).toContain('frame/standard/normal/cl');
        expect(assets).toContain('mask/standard/normal/blend_artifact');
    });

    it('draws the point only on transforming fronts', async () => {
        const colors = ['g'];
        const resolve = fields => resolveAssets(WalkerFrame, { colors, ...fields });
        const isFrontDFC = () => true;
        const transforming = await resolve({ isFrontDFC, isTransform: () => true });
        const modal = await resolve({ isFrontDFC, isTransform: () => false });
        const back = await resolve({ isBackDFC: () => true });

        expect(transforming).toContain('frame/notched/normal/g');
        expect(modal).toContain('frame/front/normal/g');
        expect(back).toContain('frame/back/normal/g');
    });

    it('ignores the card colors on black promos', async () => {
        const assets = await resolveAssets(BlackPromoFrame, { colors: ['u', 'b'] });

        expect(assets).toContain('frame/standard/normal/promo');
        expect(assets).toContain('mask/border/standard-promo');
        expect(assets).not.toContain('frame/standard/normal/u');
    });

    it('prints a dark footer on light borders', async () => {
        const colors = await Promise.all([footerColor('black'), footerColor('white')]);

        expect(colors).toEqual(['white', 'black']);
    });
});
