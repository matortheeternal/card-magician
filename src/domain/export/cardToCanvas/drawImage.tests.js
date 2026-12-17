import { drawSvg, imageRect } from './drawImage.js';

describe('imageRect', () => {
    const rootRect = { left: 10, top: 20 };

    it('uses the full element rect by default', () => {
        const rect = { left: 30, top: 50, width: 180, height: 120 };
        const bitmap = { width: 470, height: 470 };

        expect(imageRect(rect, bitmap, { objectFit: 'fill' }, rootRect)).toEqual({
            x: 20,
            y: 30,
            width: 180,
            height: 120
        });
    });

    it('fits and centers square images for object-fit contain', () => {
        const rect = { left: 30, top: 50, width: 180, height: 120 };
        const bitmap = { width: 480, height: 480 };

        expect(imageRect(rect, bitmap, { objectFit: 'contain' }, rootRect)).toEqual({
            x: 50,
            y: 30,
            width: 120,
            height: 120
        });
    });

    it('fits and centers wide images for object-fit contain', () => {
        const rect = { left: 30, top: 50, width: 180, height: 120 };
        const bitmap = { width: 500, height: 250 };

        expect(imageRect(rect, bitmap, { objectFit: 'contain' }, rootRect)).toEqual({
            x: 20,
            y: 45,
            width: 180,
            height: 90
        });
    });
});

describe('drawSvg', () => {
    it('preserves inherited currentColor when painting inline SVG', async () => {
        const host = document.createElement('div');
        host.style.color = 'rgb(255, 255, 255)';
        host.style.width = '20px';
        host.style.height = '20px';
        host.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"'
            + ' fill="currentColor" style="display: block; width: 20px; height: 20px">'
            + '<rect width="10" height="10"/></svg>';
        document.body.appendChild(host);

        try {
            const svg = host.querySelector('svg');
            const rect = svg.getBoundingClientRect();
            const canvas = document.createElement('canvas');
            canvas.width = 20;
            canvas.height = 20;
            const ctx = canvas.getContext('2d');
            await drawSvg(ctx, svg, rect);

            const pixel = Array.from(ctx.getImageData(10, 10, 1, 1).data);
            expect(pixel).toEqual([255, 255, 255, 255]);
        } finally {
            host.remove();
        }
    });
});
