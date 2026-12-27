import CardImagesExporter from '../main.js';

const RED_PIXEL = 'data:image/png;base64,'
    + 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAF'
    + 'BQIAX8jx0gAAAABJRU5ErkJggg==';

function emptySheet() {
    return {
        async *cardOutputs() {}
    };
}

function createExporter(config = {}) {
    const metadata = { id: 'CardImagesExporter', folder: 'images' };
    return new CardImagesExporter({
        imageType: 'png', scale: '2', bleed: '0', bleedStyle: 'black', ...config
    }, metadata);
}

async function collect(outputs) {
    const items = [];
    for await (const item of outputs) items.push(item);
    return items;
}

describe('CardImagesExporter', () => {
    let previousGame, previousProject;

    beforeEach(() => {
        previousGame = window.activeGame;
        previousProject = window.activeProject;
        window.activeGame = {
            cardSize: { width: 30, height: 40 },
            printSize: { width: 63, height: 84 }
        };
        window.activeProject = { cards: [], backImageUrl: RED_PIXEL };
    });

    afterEach(() => {
        window.activeGame = previousGame;
        window.activeProject = previousProject;
    });

    it('saves the card back once at the scaled card size with bleed', async () => {
        const exporter = createExporter({ bleed: '3' });
        const first = await collect(exporter.transform(emptySheet()));
        const second = await collect(exporter.transform(emptySheet()));
        expect(first.map(item => item.filePath)).toEqual(['CardBack.png']);
        expect(second).toEqual([]);
        const canvas = first[0].artifact.cardCanvas;
        expect([canvas.width, canvas.height]).toEqual([72, 92]);
    });

    it('labels resolutions by DPI and card size', () => {
        window.activeGame.cardSize = { width: 375, height: 523 };
        const resolution = CardImagesExporter.options.find(({ id }) => id === 'scale');
        expect(resolution.options.map(option => option.name)).toEqual([
            '150 DPI (375 × 523 px)',
            '300 DPI (750 × 1046 px)',
            '450 DPI (1125 × 1569 px)',
            '600 DPI (1500 × 2092 px)'
        ]);
    });

    it('renders cards at the whole-pixel size of a custom scale', async () => {
        const exporter = createExporter({ scale: '2.5' });
        const cardOutputs = jasmine.createSpy()
            .and.returnValue(emptySheet().cardOutputs());
        const sheet = { cardOutputs };
        await collect(exporter.transform(sheet));
        expect(cardOutputs).toHaveBeenCalledWith({ width: 75, height: 100 });
    });

    it('leaves the card back to the first part of a split export', async () => {
        const exporter = createExporter();
        exporter.savesSharedOutputs = false;
        expect(await collect(exporter.transform(emptySheet()))).toEqual([]);
    });

    it('skips the card back when it cannot be loaded', async () => {
        window.activeProject.backImageUrl = 'data:image/png;base64,broken';
        const exporter = createExporter();
        expect(await collect(exporter.transform(emptySheet()))).toEqual([]);
    });
});
