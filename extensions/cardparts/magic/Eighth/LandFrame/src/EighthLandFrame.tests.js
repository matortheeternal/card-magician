import ZendikarFrame from './ZendikarFrame.js';
import UnhingedFrame from './UnhingedFrame.js';

const context = {
    maskColor: () => ({ publish: async () => 'border' }),
};

function makeLand(color) {
    return {
        resolved: { borderColor: 'black' },
        colorIdentity: {
            colors: [{ char: color }],
            isHybrid: () => false,
            isMulticolor: () => false,
            isLand: () => true,
            isArtifact: () => false,
        },
        getCardColorKey: () => color,
        isLand: () => true,
        isArtifact: () => false,
    };
}

async function backgroundIds(FrameClass, color) {
    const card = makeLand(color);
    const frame = new FrameClass(card, context);
    const backgrounds = await frame.buildBackgrounds('frame', card);
    return backgrounds.map(background => background.id);
}

describe('Eighth land frames', () => {
    cmTest.useGame('magic');

    it('uses the Unhinged frame only when it is chosen', () => {
        expect(UnhingedFrame.matches({ frame: 'unhinged' })).toBe(true);
        expect(UnhingedFrame.matches({ frame: 'zendikar' })).toBe(false);
        expect(ZendikarFrame.matches({})).toBe(true);
    });

    it('draws the Unhinged name tab above the border', async () => {
        const ids = await backgroundIds(UnhingedFrame, 'g');
        expect(ids.indexOf('unhinged')).toBeGreaterThan(ids.indexOf('border'));
    });

    it('shows a mana symbol only on single-color Zendikar lands', async () => {
        expect(await backgroundIds(ZendikarFrame, 'g')).toContain('land-symbol');
        expect(await backgroundIds(ZendikarFrame, 'm')).not.toContain('land-symbol');
        expect(await backgroundIds(UnhingedFrame, 'g')).not.toContain('land-symbol');
    });
});
