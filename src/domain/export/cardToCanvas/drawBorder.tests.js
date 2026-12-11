import { drawBorder } from './drawBorder.js';

const RED = [255, 0, 0, 255];
const BLUE = [0, 0, 255, 255];
const EMPTY = [0, 0, 0, 0];

function side(width, color = 'rgb(255, 0, 0)', lineStyle = 'solid') {
    return { width: `${width}px`, color, lineStyle };
}

const DEFAULTS = {
    top: side(0), right: side(0), bottom: side(0), left: side(0),
    radius: '0px', borderImageSource: 'none'
};

function getStyle(overrides = {}) {
    const options = { ...DEFAULTS, ...overrides };
    const style = { borderImageSource: options.borderImageSource };
    for (const name of ['Top', 'Right', 'Bottom', 'Left']) {
        const value = options[name.toLowerCase()];
        style[`border${name}Width`] = value.width;
        style[`border${name}Color`] = value.color;
        style[`border${name}Style`] = value.lineStyle;
    }
    for (const corner of ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'])
        style[`border${corner}Radius`] = options.radius;
    return style;
}

function getPixel(ctx, x, y) {
    return Array.from(ctx.getImageData(x, y, 1, 1).data);
}

function render(style, width = 100, height = 60) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const rect = new DOMRect(0, 0, width, height);
    drawBorder(ctx, { getBoundingClientRect: () => rect }, style, rect);
    return ctx;
}

describe('drawBorder', () => {
    it('paints a single side inside the border box', () => {
        const ctx = render(getStyle({ bottom: side(4) }));

        expect(getPixel(ctx, 50, 58)).toEqual(RED);
        expect(getPixel(ctx, 50, 54)).toEqual(EMPTY);
        expect(getPixel(ctx, 1, 30)).toEqual(EMPTY);
    });

    it('paints each side in its own color', () => {
        const ctx = render(getStyle({
            top: side(4, 'rgb(0, 0, 255)'), left: side(4)
        }));

        expect(getPixel(ctx, 50, 1)).toEqual(BLUE);
        expect(getPixel(ctx, 1, 30)).toEqual(RED);
        expect(getPixel(ctx, 50, 30)).toEqual(EMPTY);
    });

    it('follows rounded corners', () => {
        const all = side(4);
        const ctx = render(getStyle({
            top: all, right: all, bottom: all, left: all, radius: '20px'
        }));

        expect(getPixel(ctx, 0, 0)).toEqual(EMPTY);
        expect(getPixel(ctx, 50, 1)).toEqual(RED);
    });

    it('skips hidden sides and border images', () => {
        const hidden = render(getStyle({ bottom: side(4, 'rgb(255, 0, 0)', 'none') }));
        const imaged = render(getStyle({
            bottom: side(4), borderImageSource: 'url("box.png")'
        }));

        expect(getPixel(hidden, 50, 58)).toEqual(EMPTY);
        expect(getPixel(imaged, 50, 58)).toEqual(EMPTY);
    });
});
