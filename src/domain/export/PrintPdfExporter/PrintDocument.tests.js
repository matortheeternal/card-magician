import { PDFDocument } from 'pdf-lib';
import PrintDocument from './PrintDocument.js';
import SheetLayout from './SheetLayout.js';

const A4 = { width: 210, height: 297 };
const MAGIC = { width: 63, height: 88 };

function createFace() {
    const canvas = document.createElement('canvas');
    canvas.width = 63;
    canvas.height = 88;
    canvas.getContext('2d').fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
}

describe('PrintDocument', () => {
    it('writes a PDF with one page per sheet at the chosen page size', async () => {
        const document = await PrintDocument.create(new SheetLayout(A4, MAGIC, 0));
        for (let index = 0; index < 2; index++) {
            const page = document.addPage();
            await page.drawFace(0, createFace());
            page.drawCropMarks();
        }

        const pdf = await PDFDocument.load(await document.toBuffer());
        const [width, height] = [pdf.getPage(0).getWidth(), pdf.getPage(0).getHeight()];
        expect(pdf.getPageCount()).toBe(2);
        expect(width).toBeCloseTo(595.28, 1);
        expect(height).toBeCloseTo(841.89, 1);
    });

    it('reuses a single embedded face across multiple slots and pages', async () => {
        const document = await PrintDocument.create(new SheetLayout(A4, MAGIC, 0));
        const sharedFace = await document.embedFace(createFace());
        const firstPage = document.addPage();
        firstPage.drawEmbeddedFace(0, sharedFace);
        firstPage.drawEmbeddedFace(2, sharedFace);
        const secondPage = document.addPage();
        secondPage.drawEmbeddedFace(1, sharedFace);

        const pdf = await PDFDocument.load(await document.toBuffer());
        expect(pdf.getPageCount()).toBe(2);
    });
});
