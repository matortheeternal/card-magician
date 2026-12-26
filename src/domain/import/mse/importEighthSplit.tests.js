import ImageFieldValue from '../../card/ImageFieldValue.js';
import { importFront } from '../../../shared/testing/mseFixture.js';
import { useGame } from '../../../shared/testing/gameFixture.js';

const turnBurn = {
    name: 'Turn', casting_cost: '2U', card_color: 'blue', super_type: 'Instant',
    rule_text: 'Until end of turn, target creature loses all abilities.',
    name_2: 'Burn', casting_cost_2: '1R', card_color_2: 'red',
    super_type_2: 'Instant',
    rule_text_2: 'Burn deals 2 damage to any target.',
    rule_text_3: '<kw-a><nospellcheck>Fuse</nospellcheck></kw-a> '
        + '<i-auto>(You may cast one or both halves of this card'
        + ' from your hand.)</i-auto>',
    rarity: 'uncommon', illustrator: 'Ryan Barger', illustrator_2: 'Someone Else'
};

async function solidImage(color, width, height) {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
    return canvas.convertToBlob({ type: 'image/png' });
}

async function pixelAt(blob, x, y) {
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    return [...ctx.getImageData(x, y, 1, 1).data];
}

function captureArt() {
    spyOn(ImageFieldValue, 'fromFile').and.callFake(async blob => ({ blob }));
}

describe('MSE 2003 split import', () => {
    useGame('magic');

    it('imports both halves with their own centering', async () => {
        const front = await importFront('new-split', turnBurn, {
            center_text_1: 'always', center_text_2: 'short text only',
            grey_hybrid_name: 'no'
        });
        expect(front.template).toBe('magic/Eighth/Split');
        expect([front.bottom.name, front.top.name]).toEqual(['Turn', 'Burn']);
        expect([front.bottom.centerText, front.top.centerText])
            .toEqual(['always', 'short']);
        expect(front.hybridBlendStyle).toBe('hybrid');
        expect(front.fuseText).toBeUndefined();
    });

    it('imports the fuse text of the fuse style', async () => {
        const front = await importFront(
            'new-split-fuse', turnBurn, { center_text: 'always' }
        );
        expect(front.template).toBe('magic/Eighth/Split');
        expect(front.fuseText).toContain('Fuse (You may cast');
        expect([front.bottom.centerText, front.top.centerText])
            .toEqual(['always', 'always']);
    });

    it('never treats a Room as a different template', async () => {
        const front = await importFront('new-split', { ...turnBurn, sub_type: 'Room' });
        expect(front.template).toBe('magic/Eighth/Split');
        expect(front.roomText).toBeUndefined();
    });

    it('combines the art of both halves at the 2003 shape', async () => {
        captureArt();
        const images = {
            'left.png': await solidImage('#ff0000', 216, 152),
            'right.png': await solidImage('#0000ff', 216, 152)
        };
        const front = await importFront(
            'new-split', { ...turnBurn, image: 'left.png', image_2: 'right.png' }, {},
            { getImage: async name => images[name] }
        );
        const bitmap = await createImageBitmap(front.artImage.blob);
        expect([bitmap.width, bitmap.height]).toEqual([432, 152]);
        expect(await pixelAt(front.artImage.blob, 10, 10)).toEqual([255, 0, 0, 255]);
        expect(await pixelAt(front.artImage.blob, 420, 10)).toEqual([0, 0, 255, 255]);
        bitmap.close();
    });
});
