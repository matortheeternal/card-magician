import { cardToCanvas } from './cardToCanvas.js';

const FACE_STYLE = 'display: block; width: 100px; height: 60px;';
const BOX_STYLE = `
    .box { position: absolute; left: 20px; top: 20px; width: 20px; height: 20px; }
    .dot { width: 20px; height: 20px; background: rgb(255, 0, 0); }
`;

function createCardFace(css) {
    const face = document.createElement('cm-card-face');
    face.style.cssText = `position: relative; ${FACE_STYLE}`;
    const shadow = face.shadowRoot || face.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
        <style>${BOX_STYLE}${css}</style>
        <div class="box"><div class="dot"></div></div>
    `;
    document.body.appendChild(face);
    return face;
}

function getPixel(canvas, x, y) {
    return Array.from(canvas.getContext('2d').getImageData(x, y, 1, 1).data.slice(0, 3));
}

describe('cardToCanvas filters', () => {
    let face;

    async function render(css, scale = 1) {
        face = createCardFace(css);
        return cardToCanvas(face, { scale });
    }

    afterEach(() => {
        face?.remove();
        face = null;
    });

    it('applies a filter to an element and its children', async () => {
        const canvas = await render('.box { filter: invert(1); }');
        expect(getPixel(canvas, 30, 30)).toEqual([0, 255, 255]);
    });

    it('scales pixel lengths with the canvas', async () => {
        const canvas = await render(
            '.box { filter: drop-shadow(5px 0 0 rgb(0, 0, 255)); }',
            2
        );
        expect(getPixel(canvas, 60, 60)).toEqual([255, 0, 0]);
        expect(getPixel(canvas, 87, 60)).toEqual([0, 0, 255]);
        expect(getPixel(canvas, 93, 60)).toEqual([0, 0, 0]);
    });

    it('applies chained filters in order', async () => {
        const canvas = await render(`.box {
            filter:
                drop-shadow(5px 0 0 rgb(0, 0, 255))
                drop-shadow(5px 0 0 rgb(0, 255, 0));
        }`);
        expect(getPixel(canvas, 30, 30)).toEqual([255, 0, 0]);
        expect(getPixel(canvas, 42, 30)).toEqual([0, 0, 255]);
        expect(getPixel(canvas, 47, 30)).toEqual([0, 255, 0]);
    });

    it('applies opacity once, after the filter', async () => {
        const canvas = await render('.box { filter: invert(1); opacity: 0.5; }');
        const [red, green, blue] = getPixel(canvas, 30, 30);
        expect(red).toBe(0);
        expect(green).toBeCloseTo(128, -1);
        expect(blue).toBeCloseTo(128, -1);
    });

    it('keeps the filter inside a transformed element', async () => {
        const canvas = await render(
            '.box { filter: invert(1); transform: translateX(30px); }'
        );
        expect(getPixel(canvas, 30, 30)).toEqual([0, 0, 0]);
        expect(getPixel(canvas, 60, 30)).toEqual([0, 255, 255]);
    });
});
