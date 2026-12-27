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
        window.activeGame = { cardSize: { width: 30, height: 40 } };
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
