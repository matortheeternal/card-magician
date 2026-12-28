const TINT_COLOR_PROPERTY = '--ltc-color-danger-500';

function drawMasked(canvas, mask, drawContent) {
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(mask, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-in';
    drawContent(ctx);
    ctx.globalCompositeOperation = 'source-over';
}

export default class MaskPreview {
    showTint = true;
    pendingFrame = null;

    constructor({ liftedCanvas, tintCanvas, colorSource }) {
        this.liftedCanvas = liftedCanvas;
        this.tintCanvas = tintCanvas;
        this.colorSource = colorSource;
    }

    resize(width, height) {
        for (const canvas of [this.liftedCanvas, this.tintCanvas]) {
            canvas.width = width;
            canvas.height = height;
        }
    }

    toggleTint() {
        this.showTint = !this.showTint;
    }

    redraw(mask, image) {
        if (this.pendingFrame) return;
        this.pendingFrame = requestAnimationFrame(() => {
            this.pendingFrame = null;
            this.drawLifted(mask, image);
            this.drawTint(mask);
        });
    }

    drawLifted(mask, image) {
        drawMasked(this.liftedCanvas, mask, ctx => {
            ctx.drawImage(image, 0, 0, ctx.canvas.width, ctx.canvas.height);
        });
    }

    drawTint(mask) {
        this.tintCanvas.hidden = !this.showTint;
        const style = getComputedStyle(this.colorSource);
        const color = style.getPropertyValue(TINT_COLOR_PROPERTY);
        drawMasked(this.tintCanvas, mask, ctx => {
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        });
    }
}
