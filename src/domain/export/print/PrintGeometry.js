import { MILLIMETRES_PER_INCH } from './units.js';

export default class PrintGeometry {
    constructor(printSize, { dpi, bleed }) {
        this.printSize = printSize;
        this.dpi = dpi;
        this.bleed = bleed;
    }

    toPixels(millimetres) {
        return Math.round(millimetres / MILLIMETRES_PER_INCH * this.dpi);
    }

    get trimWidth() {
        return this.toPixels(this.printSize.width);
    }

    get trimHeight() {
        return this.toPixels(this.printSize.height);
    }

    get bleedPixels() {
        return this.toPixels(this.bleed);
    }
}
