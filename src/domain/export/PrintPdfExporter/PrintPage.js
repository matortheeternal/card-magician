import { rgb } from 'pdf-lib';
import { canvasToJpeg } from '../print/canvasToJpeg.js';
import { millimetresToPoints } from '../print/units.js';
import { cropMarks } from './cropMarks.js';

const MARK_THICKNESS = 0.25;
const MARK_COLOR = rgb(0, 0, 0);

export default class PrintPage {
    constructor(pdf, page, layout) {
        this.pdf = pdf;
        this.page = page;
        this.layout = layout;
    }

    toPdfPoint({ x, y }) {
        return {
            x: millimetresToPoints(x),
            y: this.page.getHeight() - millimetresToPoints(y)
        };
    }

    toPdfRect({ x, y, width, height }) {
        return {
            ...this.toPdfPoint({ x, y: y + height }),
            width: millimetresToPoints(width),
            height: millimetresToPoints(height)
        };
    }

    drawEmbeddedFace(slotIndex, image) {
        this.page.drawImage(image, this.toPdfRect(this.layout.printedArea(slotIndex)));
    }

    async drawFace(slotIndex, faceCanvas) {
        const image = await this.pdf.embedJpg(await canvasToJpeg(faceCanvas));
        this.drawEmbeddedFace(slotIndex, image);
    }

    drawCropMarks() {
        for (const mark of cropMarks(this.layout)) {
            this.page.drawLine({
                start: this.toPdfPoint(mark.from),
                end: this.toPdfPoint(mark.to),
                thickness: MARK_THICKNESS,
                color: MARK_COLOR
            });
        }
    }
}
