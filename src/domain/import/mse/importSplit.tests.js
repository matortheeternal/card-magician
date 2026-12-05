import { importCard, importMseFile } from './importMse.js';
import MseFileAdapter from './MseFileAdapter.js';
import { buildCard } from '../../card/cardBuilder.js';
import ImageFieldValue from '../../card/ImageFieldValue.js';
import { cardToCanvas } from '../../export/cardToCanvas/cardToCanvas.js';
import { resolveFaceTemplate } from '../../template/templateRegistry.js';
import { useGame } from '../../../shared/testing/gameFixture.js';
import platform from '../../../shared/platformAdapter.js';
import '../../../ui/components/cardFace/CardFace.js';
import { openContext, restoreContext } from '../../../ui/systems/objectUrlSystem.js';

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

const room = {
    name: 'Gallery', casting_cost: '2U', super_type: 'Enchantment', sub_type: 'Room',
    rule_text: 'Draw a card.',
    name_2: 'Workshop', casting_cost_2: '1R', rule_text_2: 'Discard a card.',
    rarity: 'uncommon', rule_text_4: '<i-auto>(Unlock either door.)</i-auto>'
};

async function importSplit(mseCard, adapter = {}, styling = {}) {
    const failures = [];
    const mseSet = {
        stylesheet: 'm15-split-fusable',
        stylesheet_version: '2026-09-06',
        styling: { 'magic-m15-split-fusable': styling }
    };
    const card = await importCard(mseSet, mseCard, adapter,
                                  error => failures.push(error.message));
    expect(failures).toEqual([]);
    return card;
}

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

function colorChars(face) {
    return activeGame.ColorIdentity.fromCardFace(face).colors.map(color => color.char);
}

describe('MSE split import', () => {
    useGame('magic');

    let urlContext;
    beforeEach(() => { urlContext = openContext(); });
    afterEach(() => restoreContext(urlContext));

    it('imports the left card as the bottom half and the right as the top', async () => {
        const { front } = await importSplit(turnBurn);
        expect(front.template).toBe('magic/M15/Split');
        expect([front.bottom.name, front.top.name]).toEqual(['Turn', 'Burn']);
        expect(front.bottom.manaCost.toString()).toBe('2U');
        expect(front.top.rulesText).toBe('Burn deals 2 damage to any target.');
        expect(colorChars(front.bottom)).toEqual(['u']);
        expect(colorChars(front.top)).toEqual(['r']);
        expect(front.rarity).toBe('uncommon');
        expect(front.illustrator).toBe('Ryan Barger');
        expect(front.top.illustrator).toBeUndefined();
    });

    it('imports fuse text onto the card face', async () => {
        const { front } = await importSplit(turnBurn);
        expect(front.fuseText).toBe(
            'Fuse (You may cast one or both halves of this card from your hand.)'
        );
        expect(front.top.fuseText).toBeUndefined();
        expect(front.bottom.fuseText).toBeUndefined();
    });

    it('imports the stamp onto the whole card', async () => {
        const { front } = await importSplit({
            ...turnBurn, card_stamp: 'acorn', card_stamp_2: 'heart'
        });
        expect(front.cardStamp).toBe('acorn');
        expect(front.top.cardStamp).toBeUndefined();
        expect(front.bottom.cardStamp).toBeUndefined();
    });

    it('leaves fuse text unset on unfused split cards', async () => {
        const { front } = await importSplit({ ...turnBurn, rule_text_3: '' });
        expect(front.fuseText).toBeUndefined();
    });

    it('skips room text', async () => {
        const { front } = await importSplit({ ...turnBurn, rule_text_4: 'Room text' });
        expect(JSON.stringify(front)).not.toContain('Room text');
    });

    it('imports a Room with a single spanning image', async () => {
        captureArt();
        const image = await solidImage('#00ff00', 448, 151);
        const getImage = jasmine.createSpy('getImage').and.resolveTo(image);
        const { front } = await importSplit({ ...room, image: 'room.png' }, { getImage });
        expect(front.template).toBe('magic/M15/Room');
        expect(front.roomText).toBe('(Unlock either door.)');
        expect(front.fuseText).toBeUndefined();
        expect(front.bottom.subType).toBe('Room');
        expect(front.top.name).toBe('Workshop');
        expect(front.artImage.blob).toBe(image);
        expect(getImage).toHaveBeenCalledOnceWith('room.png');
    });

    it('imports reminder text from the legacy Room field', async () => {
        const { front } = await importSplit({
            ...room, stylesheet_version: '2026-08-01',
            rule_text_4: '', rule_text_3: '(Unlock either door.)'
        });
        expect(front.roomText).toBe('(Unlock either door.)');
        expect(front.fuseText).toBeUndefined();
    });

    it('imports a Room from a set whose base stylesheet is M15 Split', async () => {
        const adapter = new MseFileAdapter();
        spyOn(adapter, 'rawSetText').and.resolveTo([
            'mse version: 2.6.0',
            'game: magic',
            'game version: 2026-09-06',
            'stylesheet: m15-split-fusable',
            'stylesheet version: 2026-09-06',
            'set info:',
            '\ttitle: Rooms',
            'card:',
            '\tname: Gallery',
            '\tsuper type: Enchantment',
            '\tsub type: Room',
            '\tname 2: Workshop',
            '\trule text 4: (Unlock either door.)'
        ].join('\n'));
        spyOn(MseFileAdapter, 'load').and.resolveTo(adapter);
        const [project, failures] = await importMseFile('rooms.mse-set');
        expect(failures).toEqual([]);
        expect(project.cards.length).toBe(1);
        const { front } = project.cards[0];
        expect(front.template).toBe('magic/M15/Room');
        expect(front.roomText).toBe('(Unlock either door.)');
        expect([front.bottom.name, front.top.name]).toEqual(['Gallery', 'Workshop']);
    });

    it('flattens three Room images into one Room-shaped crop', async () => {
        captureArt();
        const images = {
            left: await solidImage('#ff0000', 224, 214),
            right: await solidImage('#0000ff', 224, 214),
            center: await solidImage('#00ff00', 49, 214)
        };
        const { front } = await importSplit({
            ...room, image: 'left', image_2: 'right', mainframe_image_2: 'center',
            has_styling: 'true', styling_data: { image_layout: 'three images' }
        }, { getImage: async name => images[name] });
        const { blob } = front.artImage;
        const bitmap = await createImageBitmap(blob);
        try {
            expect([bitmap.width, bitmap.height]).toEqual([448, 214]);
            expect(await pixelAt(blob, 10, 10)).toEqual([255, 0, 0, 255]);
            expect(await pixelAt(blob, 224, 10)).toEqual([0, 255, 0, 255]);
            expect(await pixelAt(blob, 438, 10)).toEqual([0, 0, 255, 255]);
        } finally {
            bitmap.close();
        }
    });

    it('opens saved Split Rooms in the Room template and honors forced Split', () => {
        const face = { template: 'magic/M15/Split', bottom: { subType: 'Room' } };
        expect(resolveFaceTemplate({ ...face, splitLayout: 'auto' }).id)
            .toBe('magic/M15/Room');
        expect(resolveFaceTemplate({ ...face, splitLayout: 'split' }).id)
            .toBe('magic/M15/Split');
        expect(resolveFaceTemplate(face).id).toBe('magic/M15/Split');
        const forcedRoom = { ...face, bottom: {}, splitLayout: 'room' };
        expect(resolveFaceTemplate(forcedRoom).id).toBe('magic/M15/Room');
    });

    it('renders a Room with a shared type line, reminder, and spanning art', async () => {
        const cachePath = appEnvironment.paths.data + '/cache';
        await platform.createDirectory(cachePath + '/images');
        await platform.mount('/cache', cachePath);
        const image = await solidImage('#13d861', 808, 280);
        const card = await importSplit(
            { ...room, image: 'room.png' }, { getImage: async () => image }
        );
        const { front } = await buildCard(card);
        const element = document.createElement('cm-card-face');
        element.style.width = '375px';
        element.face = front;
        document.body.append(element);
        try {
            await element.rendered();
            const root = front.dom.root;
            const roomLayout = root.querySelector('.room-shared');
            const frame = root.querySelector('.frame-room');
            expect(frame).not.toBeNull();
            expect(getComputedStyle(frame).width).toBe('482px');
            expect(root.querySelectorAll('[module="Type"]').length).toBe(1);
            expect(root.querySelectorAll('[module="Art"]').length).toBe(1);
            expect(roomLayout.querySelector('.type-line').textContent)
                .toContain('Enchantment — Room');
            expect(roomLayout.textContent).toContain('(Unlock either door.)');
            const reminder = roomLayout.querySelector('[module="RoomText"]');
            const canvas = await cardToCanvas(element, { scale: 1 });
            const context = canvas.getContext('2d');
            expect([...context.getImageData(100, 250, 1, 1).data])
                .toEqual([19, 216, 97, 255]);
            for (const x of [213, 242]) {
                const [red, green] = context.getImageData(x, 200, 1, 1).data;
                expect(green - red).toBeGreaterThan(40);
            }
            front.roomText = null;
            changed(front, 'roomText');
            await element.rendered();
            expect(reminder.textContent).toContain('You may cast either half.');
        } finally {
            element.remove();
            front.dispose();
            await platform.unmount('/cache');
        }
    });

    it('imports centered text for the half each MSE card maps to', async () => {
        const { front } = await importSplit({
            ...turnBurn, has_styling: 'true',
            styling_data: { center_text_1: 'always', center_text_2: 'short text only' }
        });
        expect(front.bottom.centerText).toBe('always');
        expect(front.top.centerText).toBe('short');
    });

    it('combines the art of both halves, left card first', async () => {
        captureArt();
        const images = {
            'left.png': await solidImage('#ff0000', 202, 140),
            'right.png': await solidImage('#0000ff', 202, 140)
        };
        const { front } = await importSplit(
            { ...turnBurn, image: 'left.png', image_2: 'right.png' },
            { getImage: async name => images[name] }
        );
        const art = front.artImage.blob;
        const bitmap = await createImageBitmap(art);
        expect(bitmap.width / bitmap.height).toBeCloseTo(808 / 280, 2);
        expect(await pixelAt(art, 10, 10)).toEqual([255, 0, 0, 255]);
        expect(await pixelAt(art, bitmap.width - 10, 10)).toEqual([0, 0, 255, 255]);
    });

    it('uses the spanning image with an inherited one-image layout', async () => {
        captureArt();
        const image = await solidImage('#00ff00', 808, 280);
        const getImage = jasmine.createSpy('getImage').and.resolveTo(image);
        const { front } = await importSplit(
            {
                ...turnBurn, image: 'one.png', image_2: 'unused.png', has_styling: 'false'
            },
            { getImage }, { image_layout: 'one image' }
        );
        expect(getImage).toHaveBeenCalledOnceWith('one.png');
        expect(front.artImage.blob).toBe(image);
    });

    it('leaves a half without art empty', async () => {
        captureArt();
        const right = await solidImage('#0000ff', 202, 140);
        const { front } = await importSplit(
            { ...turnBurn, image_2: 'right.png' },
            { getImage: async name => (name === 'right.png' ? right : null) }
        );
        const art = front.artImage.blob;
        const bitmap = await createImageBitmap(art);
        expect(await pixelAt(art, 10, 10)).toEqual([0, 0, 0, 0]);
        expect(await pixelAt(art, bitmap.width - 10, 10)).toEqual([0, 0, 255, 255]);
    });
});
