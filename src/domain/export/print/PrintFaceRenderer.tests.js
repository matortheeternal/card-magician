import PrintFaceRenderer from './PrintFaceRenderer.js';
import PrintGeometry from './PrintGeometry.js';
import { createBleedStrategy } from './bleed/bleedStrategies.js';

const MAGIC_SIZE = { width: 63, height: 88 };
const BORDER_COLOR = [20, 30, 40, 255];

function createCardCanvas() {
    const canvas = document.createElement('canvas');
    canvas.width = 375;
    canvas.height = 523;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = `rgba(${BORDER_COLOR.join(',')})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
}

function render(options) {
    const geometry = new PrintGeometry(MAGIC_SIZE, options);
    const renderer = new PrintFaceRenderer(geometry, createBleedStrategy('stretch'));
    return renderer.render(createCardCanvas());
}

describe('PrintFaceRenderer', () => {
    it('sizes a face to its physical trim size at the requested DPI', () => {
        const canvas = render({ dpi: 300, bleed: 0 });
        expect([canvas.width, canvas.height]).toEqual([744, 1039]);
    });

    it('adds bleed measured in millimetres around the trim', () => {
        const canvas = render({ dpi: 300, bleed: 3 });
        expect([canvas.width, canvas.height]).toEqual([814, 1109]);
        const ctx = canvas.getContext('2d');
        expect(Array.from(ctx.getImageData(0, 0, 1, 1).data)).toEqual(BORDER_COLOR);
    });
});
