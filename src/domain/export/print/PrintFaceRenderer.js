export default class PrintFaceRenderer {
    constructor(geometry, bleedStrategy) {
        this.geometry = geometry;
        this.bleedStrategy = bleedStrategy;
    }

    get renderWidth() {
        return this.geometry.trimWidth;
    }

    render(cardCanvas) {
        const trim = this.resizeToTrim(cardCanvas);
        return this.bleedStrategy.apply(trim, this.geometry.bleedPixels);
    }

    resizeToTrim(cardCanvas) {
        const trim = document.createElement('canvas');
        trim.width = this.geometry.trimWidth;
        trim.height = this.geometry.trimHeight;
        const ctx = trim.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(cardCanvas, 0, 0, trim.width, trim.height);
        return trim;
    }
}
