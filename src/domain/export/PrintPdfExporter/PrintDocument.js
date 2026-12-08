import { PDFDocument } from 'pdf-lib';
import ExportArtifact from '../ExportArtifact.js';
import { canvasToJpeg } from '../print/canvasToJpeg.js';
import { millimetresToPoints } from '../print/units.js';
import PrintPage from './PrintPage.js';

export default class PrintDocument extends ExportArtifact {
    static async create(layout) {
        return new PrintDocument(await PDFDocument.create(), layout);
    }

    constructor(pdf, layout) {
        super();
        this.pdf = pdf;
        this.layout = layout;
    }

    get pageDimensions() {
        const { width, height } = this.layout.pageSize;
        return [millimetresToPoints(width), millimetresToPoints(height)];
    }

    addPage() {
        const page = this.pdf.addPage(this.pageDimensions);
        return new PrintPage(this.pdf, page, this.layout);
    }

    async embedFace(faceCanvas) {
        return await this.pdf.embedJpg(await canvasToJpeg(faceCanvas));
    }

    async toBuffer() {
        return await this.pdf.save();
    }
}
