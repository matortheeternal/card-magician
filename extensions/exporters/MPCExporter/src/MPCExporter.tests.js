import MPCExporter from '../main.js';

const RED_PIXEL = 'data:image/png;base64,'
    + 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAF'
    + 'BQIAX8jx0gAAAABJRU5ErkJggg==';

function faceCanvas() {
    const canvas = document.createElement('canvas');
    canvas.width = 30;
    canvas.height = 40;
    return canvas;
}

function sheetOf(entries) {
    return {
        async *cardOutputs() {
            for (const entry of entries) yield { card: entry, cardCanvas: faceCanvas() };
        }
    };
}

function faceEntries(baseCard) {
    const card = { baseCard };
    const front = { card, faceKey: 'front' };
    return baseCard.back ? [front, { card, faceKey: 'back' }] : [front];
}

function createExporter(config = {}) {
    const metadata = { id: 'MPCExporter', folder: 'mpc' };
    return new MPCExporter({ imageType: 'jpg', bleed: '0', ...config }, metadata);
}

async function collect(outputs) {
    const items = [];
    for await (const item of outputs) items.push(item);
    return items;
}

describe('MPCExporter', () => {
    let previousGame, previousProject;
    const single = { baseName: 'Bear' };
    const otherSingle = { baseName: 'Wolf' };
    const doubleFaced = { baseName: 'Werewolf', back: {} };

    beforeEach(() => {
        previousGame = window.activeGame;
        previousProject = window.activeProject;
        window.activeGame = {
            cardSize: { width: 375, height: 523 },
            printSize: { width: 63, height: 88 }
        };
        window.activeProject = { cards: [single, otherSingle], backImageUrl: RED_PIXEL };
    });

    afterEach(() => {
        window.activeGame = previousGame;
        window.activeProject = previousProject;
    });

    it('labels its scales by DPI and size with bleed, defaulting to scale 3', () => {
        const [resolution] = MPCExporter.options;
        expect(resolution.options.map(option => option.name)).toEqual([
            '300 DPI (822 × 1118 px)',
            '450 DPI (1233 × 1677 px)',
            '600 DPI (1644 × 2236 px)'
        ]);
        expect(createExporter().config.scale).toBe('3');
    });

    it('always exports PNGs with a bleed of 18 stretched edges', () => {
        const exporter = createExporter();
        expect(exporter.config.imageType).toBe('png');
        expect(exporter.config.bleedStyle).toBe('stretch');
        expect(exporter.bleedPixels).toBe(54);
    });

    it('saves one shared back when no card is double faced', async () => {
        const exporter = createExporter();
        const entries = [single, otherSingle].flatMap(faceEntries);
        const outputs = await collect(exporter.transform(sheetOf(entries)));
        expect(outputs.map(item => item.filePath))
            .toEqual(['fronts/Bear.png', 'fronts/Wolf.png', 'backs/CardBack.png']);
        expect(exporter.getOutputCount()).toBe(3);
    });

    it('saves a back for every card when a card is double faced', async () => {
        window.activeProject.cards = [single, doubleFaced, otherSingle];
        const exporter = createExporter();
        const entries = window.activeProject.cards.flatMap(faceEntries);
        const outputs = await collect(exporter.transform(sheetOf(entries)));
        expect(outputs.map(item => item.filePath)).toEqual([
            'fronts/Bear.png', 'backs/Bear - back.png',
            'fronts/Werewolf.png', 'backs/Werewolf - back.png',
            'fronts/Wolf.png', 'backs/Wolf - back.png'
        ]);
        expect(exporter.getOutputCount()).toBe(6);
    });

    it('renders and encodes the default back once for every card', async () => {
        window.activeProject.cards = [single, doubleFaced, otherSingle];
        const exporter = createExporter();
        spyOn(exporter, 'renderCardBack').and.callThrough();
        const entries = window.activeProject.cards.flatMap(faceEntries);
        const outputs = await collect(exporter.transform(sheetOf(entries)));
        const [bearBack, wolfBack] = [outputs[1], outputs[5]].map(item => item.artifact);
        expect(exporter.renderCardBack).toHaveBeenCalledTimes(1);
        expect(bearBack.card).toBe(single);
        expect(wolfBack.card).toBe(otherSingle);
        expect(await bearBack.toBuffer()).toBe(await wolfBack.toBuffer());
        expect(await bearBack.hash()).toBe(await wolfBack.hash());
    });
});
