import { cardToCanvas } from './cardToCanvas.js';

function createCardFace(html, css = '') {
    const face = document.createElement('cm-card-face');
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
