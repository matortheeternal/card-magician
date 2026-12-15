import ClearFrame from './ClearFrame.js';
import ClearTokenFrame from '../../TokenFrame/src/ClearTokenFrame.js';
import ClearM20TokenFrame from '../../../M20/TokenFrame/src/ClearM20TokenFrame.js';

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
        frame: 'clear',
        artSize: 'frameless',
        crownStyle: 'disabled',
        nyxStyle: 'disabled',
        pathStyle: 'disabled',
        vehicleStyle: 'disabled',
        snowStyle: 'disabled',
        scrollsStyle: 'disabled',
        draftStyle: 'disabled',
        miracleStyle: 'disabled',
        alias: null,
        resolved: { borderColor: 'black' },
        resolvedStamp: null,
        colorIdentity: {
            colors: [],
            isHybrid: () => false,
            isMulticolor: () => false,
            isLand: () => false,
            isArtifact: () => false,
            isColorless: () => true,
        },
        getCardColorKey: () => 'c',
        isLand: () => false,
        isArtifact: () => false,
        isDFC: () => false,
        isFrontDFC: () => false,
        isBackDFC: () => false,
        isTransform: () => false,
        hasFaceSymbol: () => false,
        isMiracle: () => false,
        isSnow: () => false,
        isStation: () => false,
        hasAlias: () => false,
        hasNoText: () => false,
        isTall: () => false,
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
    return urls;
}

function hasAsset(urls, suffix) {
    return urls.some(url => url.endsWith(suffix));
}

describe('ClearFrame asset resolution', () => {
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

    it('uses standard and notched clear frames for DFC faces', async () => {
        const frontUrls = await resolveFrameAssets(ClearFrame, {
            isDFC: () => true,
            isFrontDFC: () => true,
            hasFaceSymbol: () => true,
        });
        const backUrls = await resolveFrameAssets(ClearFrame, {
            isDFC: () => true,
            isBackDFC: () => true,
        });
        const notchedUrls = await resolveFrameAssets(ClearFrame, {
            isDFC: () => true,
            isFrontDFC: () => true,
            isTransform: () => true,
        });

        expect(hasAsset(frontUrls, '/frame/standard/x.png')).toBeTrue();
        expect(hasAsset(backUrls, '/frame/standard/x.png')).toBeTrue();
        expect(hasAsset(notchedUrls, '/frame/notched/x.png')).toBeTrue();
    });

    it('reuses standard clear crown and miracle assets', async () => {
        const urls = await resolveFrameAssets(ClearFrame, {
            artSize: 'frameless',
            crownStyle: 'standard',
            miracleStyle: 'standard',
            isMiracle: () => true,
            isSnow: () => true,
            alias: 'Nickname',
        });

        expect(hasAsset(urls, '/element/crown/standard/x.png')).toBeTrue();
        expect(hasAsset(urls, '/element/crown/borderless/x.png')).toBeFalse();
        expect(hasAsset(urls, '/element/miracle/standard/x.png')).toBeTrue();
        expect(hasAsset(urls, '/element/miracle/snow/x.png')).toBeFalse();
        expect(hasAsset(urls, '/element/alias/standard/x.png')).toBeTrue();
    });

    it('falls back to colored assets for trims without clear variants', async () => {
        const mainUrls = await resolveFrameAssets(ClearFrame, {
            snowStyle: 'standard',
            nyxStyle: 'standard',
            pathStyle: 'standard',
            draftStyle: 'standard',
        });
        const starUrls = await resolveFrameAssets(ClearFrame, { nyxStyle: 'star' });
        const tokenUrls = await resolveFrameAssets(ClearTokenFrame, {
            artSize: undefined,
            snowStyle: 'standard',
        });
        const m20TokenUrls = await resolveFrameAssets(ClearM20TokenFrame, {
            artSize: undefined,
            snowStyle: 'standard',
            nyxStyle: 'standard',
        });

        expect(hasAsset(mainUrls, '/element/snow/c.png')).toBeTrue();
        expect(hasAsset(mainUrls, '/element/nyx/standard/c.png')).toBeTrue();
        expect(hasAsset(mainUrls, '/element/path/c.png')).toBeTrue();
        expect(hasAsset(mainUrls, '/element/draft/c.png')).toBeTrue();
        expect(hasAsset(starUrls, '/element/nyx/star/c.png')).toBeTrue();
        expect(hasAsset(tokenUrls, '/element/snow/c.png')).toBeTrue();
        expect(hasAsset(m20TokenUrls, '/element/snow/c.png')).toBeTrue();
        expect(hasAsset(m20TokenUrls, '/element/nyx/standard/c.png')).toBeTrue();
    });
});
