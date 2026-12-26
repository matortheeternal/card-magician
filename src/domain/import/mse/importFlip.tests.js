import { importCard } from './importMse.js';
import ImageFieldValue from '../../card/ImageFieldValue.js';
import { useGame } from '../../../shared/testing/gameFixture.js';

const akkiLavarunner = {
    name: 'Akki Lavarunner', casting_cost: '3R', super_type: 'Creature',
    sub_type: 'Goblin Warrior', rule_text: 'Haste', power: '1', toughness: '1',
    name_2: 'Tok-Tok, Volcano Born', super_type_2: 'Legendary Creature',
    sub_type_2: 'Goblin Shaman', rule_text_2: 'Protection from red',
    flavor_text_2: 'Tok.', card_color_2: 'red', power_2: '2', toughness_2: '2',
    rarity: 'rare', illustrator: 'Matt Cavotta'
};

async function importHalves(stylesheet, mseCard, styling = {}, adapter = {}) {
    const failures = [];
    const source = { ...mseCard, has_styling: 'true', styling_data: styling };
    const card = await importCard({ stylesheet }, source, adapter,
                                  error => failures.push(error.message));
    expect(failures).toEqual([]);
    return card.front;
}

async function solidHalves(topColor, bottomColor, width, height) {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = topColor;
    ctx.fillRect(0, 0, width, height / 2);
    ctx.fillStyle = bottomColor;
    ctx.fillRect(0, height / 2, width, height / 2);
    return canvas.convertToBlob({ type: 'image/png' });
}

async function readPixels(blob) {
    const bitmap = await createImageBitmap(blob);
    const { width, height } = bitmap;
    const ctx = new OffscreenCanvas(width, height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const at = (x, y) => [...ctx.getImageData(x * width, y * height, 1, 1).data];
    return { width, height, at };
}

function captureArt() {
    spyOn(ImageFieldValue, 'fromFile').and.callFake(async blob => ({ blob }));
}

const templatesByStylesheet = {
    'new-flip': 'magic/Eighth/Flip',
    'm15-flip': 'magic/M15/Flip'
};

describe('MSE flip import', () => {
    useGame('magic');

    for (const [stylesheet, template] of Object.entries(templatesByStylesheet)) {
        it(`imports both halves of ${stylesheet} cards`, async () => {
            const front = await importHalves(stylesheet, akkiLavarunner);
            const { top, bottom } = front;
            expect(front.template).toBe(template);
            expect([top.name, bottom.name])
                .toEqual(['Akki Lavarunner', 'Tok-Tok, Volcano Born']);
            expect(top.manaCost.toString()).toBe('3R');
            expect([top.subType, bottom.subType])
                .toEqual(['Goblin Warrior', 'Goblin Shaman']);
            expect([top.rulesText, bottom.rulesText])
                .toEqual(['Haste', 'Protection from red']);
            expect(bottom.flavorText).toBe('Tok.');
            expect([top.power, bottom.power]).toEqual(['1', '2']);
            expect([top.showPT, bottom.showPT]).toEqual([true, true]);
            expect(front.rarity).toBe('rare');
            expect(front.illustrator).toBe('Matt Cavotta');
        });

        it(`centers both halves of ${stylesheet} cards with one option`, async () => {
            const { top, bottom } = await importHalves(
                stylesheet, akkiLavarunner, { center_text: 'always' }
            );
            expect([top.centerText, bottom.centerText]).toEqual(['always', 'always']);
        });
    }

    it('imports one shared image onto the card', async () => {
        captureArt();
        const getImage = jasmine.createSpy('getImage').and.resolveTo('art');
        const front = await importHalves('new-flip', {
            ...akkiLavarunner, image: 'art.png', image_2: 'unused.png'
        }, { composite_image: 'no' }, { getImage });
        expect(getImage).toHaveBeenCalledOnceWith('art.png');
        expect(front.artImage).toEqual({ blob: 'art' });
        expect(front.top.artImage).toBeUndefined();
        expect(front.bottom.artImage).toBeUndefined();
    });

    it('combines composite images with the second one upside down', async () => {
        captureArt();
        const images = {
            'top.png': await solidHalves('#ff0000', '#00ff00', 165, 182),
            'bottom.png': await solidHalves('#0000ff', '#ffffff', 165, 182)
        };
        const front = await importHalves('new-flip', {
            ...akkiLavarunner, image: 'top.png', image_2: 'bottom.png'
        }, { composite_image: 'yes' }, { getImage: async name => images[name] });
        const { width, height, at } = await readPixels(front.artImage.blob);
        expect(width / height).toBeCloseTo(313 / 181, 1);
        expect(at(0.1, 0.1)).toEqual([255, 0, 0, 255]);
        expect(at(0.1, 0.9)).toEqual([0, 255, 0, 255]);
        expect(at(0.9, 0.1)).toEqual([255, 255, 255, 255]);
        expect(at(0.9, 0.9)).toEqual([0, 0, 255, 255]);
    });

    it('keeps the lower color only when it says something new', async () => {
        const same = await importHalves('new-flip', akkiLavarunner);
        const other = await importHalves('new-flip', {
            ...akkiLavarunner, card_color_2: 'black'
        });
        const indicator = await importHalves('m15-flip', akkiLavarunner, {
            bottom_card_color_indicator: 'yes'
        });
        expect(same.bottom.colorOverride).toBeUndefined();
        expect(other.bottom.colorOverride).toEqual(['b']);
        expect(indicator.bottom.colorOverride).toEqual(['r']);
    });

    it('imports the hybrid name option of the 2003 style', async () => {
        const front = await importHalves('new-flip', akkiLavarunner, {
            grey_hybrid_name: 'no', inverted_common_symbol: 'yes'
        });
        expect(front.hybridBlendStyle).toBe('hybrid');
        expect(front.commonSymbolStyle).toBe('inverted');
    });
});
