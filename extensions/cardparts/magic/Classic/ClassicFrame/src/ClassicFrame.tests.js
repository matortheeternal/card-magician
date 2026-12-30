import ClassicFrame from './ClassicFrame.js';
import ClearFrame from './ClearFrame.js';
import ShiftedFrame from './ShiftedFrame.js';
import ShiftedBackFrame from './ShiftedBackFrame.js';
import classicOptions from './options.js';
import TokenFrame from '../../ClassicTokenFrame/src/TokenFrame.js';

const FILE_EXTENSION = /\.[^./]+$/;

function makeContext(urls) {
    const record = (...images) => {
        urls.push(...images.filter(image => typeof image === 'string'));
        return { publish: async () => '' };
    };
    return { maskImage: record, maskedBlend: record, linearBlend: record };
}

function makeCard({ colors, artifact = false, ...fields }) {
    return {
        multicolorGradient: 'none',
        artifactGradient: 'full',
        colorlessStyle: 'eldrazi',
        resolved: {},
        colorIdentity: {
            colors: colors.map(char => ({ char })),
            isHybrid: () => false,
            isMulticolor: () => colors.length > 1,
            isLand: () => false,
            isArtifact: () => artifact,
        },
        getCardColorKey: () => (colors.length > 1 ? 'm' : colors[0]),
        isLand: () => false,
        isArtifact: () => artifact,
        ...fields,
    };
}

function assetName(url) {
    return url.split('/assets/')[1].replace(FILE_EXTENSION, '');
}

async function frameAssets(FrameClass, fields) {
    const urls = [];
    const card = makeCard(fields);
    const frame = new FrameClass(card, makeContext(urls));
    await frame.resolveFrame(card);
    return urls.map(assetName);
}

describe('Classic frames', () => {
    let previousGame;

    beforeEach(() => {
        previousGame = globalThis.activeGame;
        globalThis.activeGame = { customManaSymbols: { customColor: () => undefined } };
    });

    afterEach(() => {
        globalThis.activeGame = previousGame;
    });

    it('blends colored artifacts into the artifact frame', async () => {
        const urls = await frameAssets(ClassicFrame, { colors: ['u'], artifact: true });

        expect(urls).toContain('frame/classic/a');
        expect(urls).toContain('mask/classic/blend_gradient_full');
    });

    it('draws only the backs of shifted double-faced cards with the back frame', () => {
        const front = { frame: 'shifted', isBackDFC: () => false };
        const back = { frame: 'shifted', isBackDFC: () => true };
        const classicBack = { frame: 'classic', isBackDFC: () => true };

        expect(ShiftedBackFrame.matches(back)).toBe(true);
        expect(ShiftedBackFrame.matches(front)).toBe(false);
        expect(ShiftedBackFrame.matches({ frame: 'shifted' })).toBe(false);
        expect(ShiftedBackFrame.matches(classicBack)).toBe(false);
    });

    it('lays the panels of the back over the shifted frame', async () => {
        const back = await frameAssets(ShiftedBackFrame, { colors: ['u'] });
        const front = await frameAssets(ShiftedFrame, { colors: ['u'] });

        expect(back).toContain('frame/shifted/u');
        expect(back).toContain('frame/shifted_back/u');
        expect(back).toContain('mask/shifted_back/trim');
        expect(front).not.toContain('frame/shifted_back/u');
    });

    it('draws colored artifacts without a gradient by default', () => {
        const option = classicOptions.find(({ id }) => id === 'artifactGradient');

        expect(option.default).toBe('none');
    });

    it('keeps the frame of the color on artifacts without a gradient', async () => {
        const fields = { artifact: true, artifactGradient: 'none' };
        const blue = await frameAssets(ClassicFrame, { ...fields, colors: ['u'] });
        const gold = await frameAssets(ClassicFrame, { ...fields, colors: ['u', 'r'] });
        const token = await frameAssets(TokenFrame, { ...fields, colors: ['u'] });

        expect(blue).not.toContain('frame/classic/a');
        expect(gold).not.toContain('frame/classic/a');
        expect(token).not.toContain('frame/token/a');
    });

    it('draws the tombstone when it is switched on', async () => {
        const hasTombstone = async (FrameClass, tombstone) => {
            const card = makeCard({ colors: ['b'], tombstone });
            const frame = new FrameClass(card, makeContext([]));
            return Boolean(await frame.resolveTombstone());
        };

        expect(await hasTombstone(ClassicFrame, true)).toBeTrue();
        expect(await hasTombstone(ClearFrame, true)).toBeTrue();
        expect(await hasTombstone(ClassicFrame, false)).toBeFalse();
    });

    it('spaces only the printed word of tokens', () => {
        const nameStyle = name =>
            new TokenFrame(makeCard({ colors: ['g'], name }), makeContext([])).nameStyle;

        expect(nameStyle('TOKEN')['letter-spacing']).toBeDefined();
        expect(nameStyle('Token')).toEqual({});
        expect(nameStyle('Bear')).toEqual({});
    });
});
