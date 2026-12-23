import { loadImage } from '../../../shared/imageUtils.js';
import { luminanceToAlpha } from '../luminanceToAlpha.js';
import ImageFieldValue from '../../card/ImageFieldValue.js';
import MaskHistory from './MaskHistory.js';

const MAX_MASK_SIZE = 2048;
const OPAQUE = 255;

export function popmaskSize(sourceWidth, sourceHeight) {
    const scale = Math.min(1, MAX_MASK_SIZE / Math.max(sourceWidth, sourceHeight));
    return {
        width: Math.max(1, Math.round(sourceWidth * scale)),
        height: Math.max(1, Math.round(sourceHeight * scale))
    };
}

function canvasToBlob(canvas) {
    return new Promise(resolve => {
        canvas.toBlob(resolve, 'image/png');
    });
}

export default class PopmaskDraft {
    history = new MaskHistory();
    changed = false;

    constructor(width, height) {
        this.canvas = document.createElement('canvas');
        this.canvas.width = width;
        this.canvas.height = height;
        this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    }

    static async create(sourceWidth, sourceHeight, popmaskUrl) {
        const { width, height } = popmaskSize(sourceWidth, sourceHeight);
        const draft = new this(width, height);
        if (popmaskUrl) await draft.load(popmaskUrl);
        return draft;
    }

    get width() {
        return this.canvas.width;
    }

    get height() {
        return this.canvas.height;
    }

    async load(url) {
        const image = await loadImage(url);
        this.ctx.drawImage(luminanceToAlpha(image, this.width, this.height), 0, 0);
    }

    get alpha() {
        const { data } = this.ctx.getImageData(0, 0, this.width, this.height);
        const alpha = new Uint8ClampedArray(this.width * this.height);
        for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];
        return alpha;
    }

    set alpha(alpha) {
        const imageData = this.ctx.createImageData(this.width, this.height);
        const data = imageData.data;
        for (let i = 0; i < alpha.length; i++) {
            data.fill(OPAQUE, i * 4, i * 4 + 3);
            data[i * 4 + 3] = alpha[i];
        }
        this.ctx.putImageData(imageData, 0, 0);
    }

    get isEmpty() {
        return this.alpha.every(value => value === 0);
    }

    beginEdit() {
        this.history.record(this.alpha);
        this.changed = true;
    }

    undo() {
        const previous = this.history.undo(this.alpha);
        if (previous) this.alpha = previous;
        return Boolean(previous);
    }

    redo() {
        const next = this.history.redo(this.alpha);
        if (next) this.alpha = next;
        return Boolean(next);
    }

    stroke(from, to, size, erase) {
        const ctx = this.ctx;
        ctx.save();
        ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
        ctx.strokeStyle = ctx.fillStyle = '#fff';
        ctx.lineWidth = size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(to.x, to.y, size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    applySelection(selection, erase) {
        const alpha = this.alpha;
        const value = erase ? 0 : OPAQUE;
        for (let i = 0; i < alpha.length; i++)
            if (selection[i]) alpha[i] = value;
        this.alpha = alpha;
    }

    clear() {
        this.ctx.clearRect(0, 0, this.width, this.height);
    }

    invert() {
        const alpha = this.alpha;
        for (let i = 0; i < alpha.length; i++) alpha[i] = OPAQUE - alpha[i];
        this.alpha = alpha;
    }

    async toImageValue() {
        const grayscale = document.createElement('canvas');
        grayscale.width = this.width;
        grayscale.height = this.height;
        const ctx = grayscale.getContext('2d');
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.drawImage(this.canvas, 0, 0);
        const blob = await canvasToBlob(grayscale);
        const file = new File([blob], 'popmask.png', { type: 'image/png' });
        return ImageFieldValue.fromFile(file);
    }
}
