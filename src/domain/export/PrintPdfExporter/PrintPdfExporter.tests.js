import { PDFDocument } from 'pdf-lib';
import CardSheetArtifact from '../CardSheetExporter/CardSheetArtifact.js';
import PrintPage from './PrintPage.js';
import PrintPdfExporter, { PRINT_PDF_EXPORTER_ID } from './PrintPdfExporter.js';

const MAGIC_PRINT_SIZE = { width: 63, height: 88 };

function createCanvas(color) {
    const canvas = document.createElement('canvas');
    canvas.width = 63;
    canvas.height = 88;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
}

function createBackDataUrl() {
    return createCanvas('#224466').toDataURL('image/png');
}

function createExporter(config = {}) {
    return new PrintPdfExporter(config, { id: PRINT_PDF_EXPORTER_ID });
}

async function collectPdf(exporter) {
    await exporter.prepare();
    const outputs = [];
    for await (const output of exporter.produce())
        outputs.push(output);
    return await PDFDocument.load(await outputs[0].artifact.toBuffer());
}

describe('PrintPdfExporter', () => {
    let originalProject;
    let originalGame;

    beforeEach(() => {
        originalProject = window.activeProject;
        originalGame = window.activeGame;
        window.activeGame = { printSize: MAGIC_PRINT_SIZE };
        spyOn(CardSheetArtifact.prototype, 'cardOutputs')
            .and.callFake(function () {
                const entries = this.cards;
                return (async function* () {
                    for (const entry of entries)
                        yield { card: entry, cardCanvas: createCanvas('#112233') };
                })();
            });
    });

    afterEach(() => {
        window.activeProject = originalProject;
        window.activeGame = originalGame;
    });

    it('enables printing card backs by default', () => {
        const exporter = createExporter();
        expect(exporter.config.printBacks).toBe('yes');
        expect(exporter.includeCardBacks).toBe(true);
    });

    it('alternates front and back pages across sheets when enabled', async () => {
        window.activeProject = {
            cards: Array.from({ length: 10 }, () => ({ front: {} })),
            backImageUrl: createBackDataUrl()
        };
        const exporter = createExporter({ pageSize: 'a4' });
        const pdf = await collectPdf(exporter);

        expect(pdf.getPageCount()).toBe(4);
        expect(exporter.getOutputCount()).toBe(21);
    });

    it('positions back faces in reverse horizontal order on each row', async () => {
        window.activeProject = {
            cards: [
                { front: {} },
                { front: {}, back: {} }
            ],
            backImageUrl: createBackDataUrl()
        };
        const placements = [];
        const originalDraw = PrintPage.prototype.drawEmbeddedFace;
        spyOn(PrintPage.prototype, 'drawEmbeddedFace')
            .and.callFake(function (slotIndex, image) {
                placements.push({ page: this.page, slotIndex, image });
                return originalDraw.call(this, slotIndex, image);
            });

        const exporter = createExporter({ pageSize: 'a4' });
        const pdf = await collectPdf(exporter);

        expect(pdf.getPageCount()).toBe(2);
        const frontSlots = placements.slice(0, 2).map(p => p.slotIndex);
        const backPlacements = placements.slice(2);
        expect(frontSlots).toEqual([0, 1]);
        expect(backPlacements.map(p => p.slotIndex)).toEqual([2, 1]);
        expect(backPlacements[0].page).not.toBe(placements[0].page);
        expect(backPlacements[0].page).toBe(backPlacements[1].page);
    });

    it('reuses one embedded image for all default card backs', async () => {
        window.activeProject = {
            cards: Array.from({ length: 4 }, () => ({ front: {} })),
            backImageUrl: createBackDataUrl()
        };
        const backImages = [];
        const originalDraw = PrintPage.prototype.drawEmbeddedFace;
        spyOn(PrintPage.prototype, 'drawEmbeddedFace')
            .and.callFake(function (slotIndex, image) {
                backImages.push(image);
                return originalDraw.call(this, slotIndex, image);
            });

        const exporter = createExporter({ pageSize: 'a4' });
        await collectPdf(exporter);

        const defaultBacks = backImages.slice(4);
        expect(defaultBacks.length).toBe(4);
        expect(new Set(defaultBacks).size).toBe(1);
    });

    it('omits back pages and keeps DFC backs adjacent when disabled', async () => {
        window.activeProject = {
            cards: [
                { front: {} },
                { front: {}, back: {} }
            ],
            backImageUrl: createBackDataUrl()
        };
        const exporter = createExporter({ pageSize: 'a4', printBacks: 'no' });
        const pdf = await collectPdf(exporter);

        expect(pdf.getPageCount()).toBe(1);
        expect(exporter.getOutputCount()).toBe(4);
    });
});
