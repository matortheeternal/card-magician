import { cardToCanvas } from './cardToCanvas.js';

function createCardFace(html, css = '') {
    const face = document.createElement('cm-card-face');
    face.style.position = 'relative';
    face.style.display = 'block';
    face.style.width = '200px';
    face.style.height = '60px';
    const shadow = face.shadowRoot || face.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>${css}</style>${html}`;
    document.body.appendChild(face);
    return face;
}

function countDifferingPixels(canvasA, canvasB, width, height, threshold = 20) {
    const dataA = canvasA.getContext('2d').getImageData(0, 0, width, height).data;
    const dataB = canvasB.getContext('2d').getImageData(0, 0, width, height).data;
    let diff = 0;
    for (let i = 0; i < dataA.length; i += 4)
        if (Math.abs(dataA[i] - dataB[i]) > threshold) diff++;
    return diff;
}

function hasNonBlackPixels(canvas, x, y, width, height) {
    const ctx = canvas.getContext('2d');
    const { data } = ctx.getImageData(x, y, width, height);
    for (let i = 0; i < data.length; i += 4)
        if (data[i] > 20 || data[i + 1] > 20 || data[i + 2] > 20) return true;
    return false;
}

describe('cardToCanvas overflow and ellipsis', () => {
    let face;

    afterEach(() => {
        face?.remove();
        face = null;
    });

    it('does not clip child elements of an overflow: hidden element', async () => {
        face = createCardFace(
            '<div class="clip"><div class="wide"></div></div>',
            `
            .clip { width: 80px; height: 40px; overflow: hidden; }
            .wide { width: 180px; height: 40px; background: #ffffff; }
            `
        );

        const canvas = await cardToCanvas(face, { scale: 1 });
        expect(hasNonBlackPixels(canvas, 10, 10, 60, 20)).toBeTrue();
        expect(hasNonBlackPixels(canvas, 90, 10, 80, 20)).toBeTrue();
    });

    it('truncates overflowing text with ellipsis when text-overflow: ellipsis is set',
       async () => {
           face = createCardFace(
               '<div class="box">ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789</div>',
               `
               .box {
                   width: 70px;
                   font: 14px sans-serif;
                   color: #ffffff;
                   white-space: nowrap;
                   overflow: hidden;
                   text-overflow: ellipsis;
               }
               `
           );

           const canvas = await cardToCanvas(face, { scale: 1 });
           expect(hasNonBlackPixels(canvas, 0, 0, 70, 30)).toBeTrue();
           expect(hasNonBlackPixels(canvas, 74, 0, 120, 30)).toBeFalse();

           const clippedFace = createCardFace(
               '<div class="box">ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789</div>',
               `
               .box {
                   width: 70px;
                   font: 14px sans-serif;
                   color: #ffffff;
                   white-space: nowrap;
                   overflow: hidden;
                   text-overflow: clip;
               }
               `
           );
           try {
               const clippedCanvas = await cardToCanvas(clippedFace, { scale: 1 });
               expect(countDifferingPixels(canvas, clippedCanvas, 70, 30, 20))
                   .toBeGreaterThan(0);
           } finally {
               clippedFace.remove();
           }
       }
    );

    it('does not add ellipsis when text fits inside the container', async () => {
        face = createCardFace(
            '<div class="box">Hi</div>',
            `
            .box {
                width: 120px;
                font: 14px sans-serif;
                color: #ffffff;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            `
        );
        const plainFace = createCardFace(
            '<div class="box">Hi</div>',
            `
            .box {
                width: 120px;
                font: 14px sans-serif;
                color: #ffffff;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: clip;
            }
            `
        );
        try {
            const canvasA = await cardToCanvas(face, { scale: 1 });
            const canvasB = await cardToCanvas(plainFace, { scale: 1 });
            expect(countDifferingPixels(canvasA, canvasB, 120, 30, 5)).toBe(0);
        } finally {
            plainFace.remove();
        }
    });
});

function edgePixels(canvas) {
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    const edges = [
        [0, 0, width, 1],
        [0, height - 1, width, 1],
        [0, 0, 1, height],
        [width - 1, 0, 1, height]
    ];
    return edges.flatMap(edge => Array.from(ctx.getImageData(...edge).data));
}

describe('cardToCanvas visibility', () => {
    let face;

    afterEach(() => {
        face?.remove();
        face = null;
    });

    it('leaves out hidden elements but paints visible ones inside them', async () => {
        face = createCardFace(
            '<div class="hidden"><div></div><div class="shown"></div></div>',
            `
            div { width: 100px; height: 20px; background: #ffffff; }
            .hidden { height: 60px; visibility: hidden; }
            .shown { visibility: visible; }
            `
        );

        const canvas = await cardToCanvas(face, { scale: 1 });
        expect(hasNonBlackPixels(canvas, 0, 0, 100, 19)).toBeFalse();
        expect(hasNonBlackPixels(canvas, 0, 21, 100, 18)).toBeTrue();
        expect(hasNonBlackPixels(canvas, 0, 41, 100, 19)).toBeFalse();
    });
});

describe('cardToCanvas edges', () => {
    let face;

    afterEach(() => face?.remove());

    async function renderWhiteFace(width, height, options) {
        face = createCardFace(
            '<div class="fill"></div>',
            '.fill { width: 100%; height: 100%; background: #ffffff; }'
        );
        face.style.width = `${width}px`;
        face.style.height = `${height}px`;
        return cardToCanvas(face, options);
    }

    function expectSolidEdges(canvas) {
        expect(edgePixels(canvas).every(value => value === 255)).toBeTrue();
    }

    it('fills every edge pixel of a card at whole and fractional scales', async () => {
        for (const scale of [1, 2, 2.5, 3, 3.3]) {
            expectSolidEdges(await renderWhiteFace(375, 523, { scale }));
            face.remove();
        }
    });

    it('keeps the card size when display scaling makes it fractional', async () => {
        const options = { scale: 3 };
        for (const offset of [-0.02, 0.02]) {
            const canvas = await renderWhiteFace(375 + offset, 523 + offset, options);
            expect([canvas.width, canvas.height]).toEqual([1125, 1569]);
            expectSolidEdges(canvas);
            face.remove();
        }
    });

    it('fills every edge pixel when rendered to a requested width', async () => {
        const canvas = await renderWhiteFace(374.98, 523, { width: 744 });
        expect(canvas.width).toBe(744);
        expectSolidEdges(canvas);
    });

    it('renders to a requested width and height', async () => {
        const canvas = await renderWhiteFace(375, 523.4, { width: 938, height: 1308 });
        expect([canvas.width, canvas.height]).toEqual([938, 1308]);
        expectSolidEdges(canvas);
    });
});

describe('cardToCanvas masks', () => {
    const halfWhiteMask = 'data:image/svg+xml,'
        + '%3Csvg xmlns="http://www.w3.org/2000/svg" width="20" height="10"%3E'
        + '%3Crect width="20" height="10" fill="%23000"/%3E'
        + '%3Crect width="10" height="10" fill="%23fff"/%3E%3C/svg%3E';
    const halfOpaqueMask = 'data:image/svg+xml,'
        + '%3Csvg xmlns="http://www.w3.org/2000/svg" width="20" height="10"%3E'
        + '%3Crect width="10" height="10" fill="%23000"/%3E%3C/svg%3E';
    let face;

    afterEach(() => {
        face?.remove();
        face = null;
    });

    function createMaskedFace(maskUrl, mode) {
        return createCardFace('<div class="masked"></div>', `
            .masked {
                width: 200px;
                height: 60px;
                background: #ffffff;
                mask-image: url('${maskUrl}');
                mask-size: 100% 100%;
                mask-repeat: no-repeat;
                mask-mode: ${mode};
            }
        `);
    }

    it('hides the parts of an element a luminance mask leaves black', async () => {
        face = createMaskedFace(halfWhiteMask, 'luminance');

        const canvas = await cardToCanvas(face, { scale: 1 });
        expect(hasNonBlackPixels(canvas, 10, 10, 80, 40)).toBeTrue();
        expect(hasNonBlackPixels(canvas, 110, 10, 80, 40)).toBeFalse();
    });

    it('hides the parts of an element an alpha mask leaves transparent', async () => {
        face = createMaskedFace(halfOpaqueMask, 'alpha');

        const canvas = await cardToCanvas(face, { scale: 1 });
        expect(hasNonBlackPixels(canvas, 10, 10, 80, 40)).toBeTrue();
        expect(hasNonBlackPixels(canvas, 110, 10, 80, 40)).toBeFalse();
    });
});

describe('cardToCanvas display: contents', () => {
    let face;

    afterEach(() => {
        face?.remove();
        face = null;
    });

    it('stacks the children of a display: contents element with its parent', async () => {
        face = createCardFace(
            '<div class="cover"></div>'
                + '<div class="contents"><div class="top"></div></div>',
            `
            .cover { position: absolute; inset: 0; z-index: 1; background: #000; }
            .contents { display: contents; position: relative; z-index: 0; }
            .top { position: absolute; inset: 0; z-index: 2; background: #fff; }
            `
        );

        const canvas = await cardToCanvas(face, { scale: 1 });
        expect(hasNonBlackPixels(canvas, 10, 10, 180, 40)).toBeTrue();
    });
});
