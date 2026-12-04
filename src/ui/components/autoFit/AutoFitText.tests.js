import './AutoFitText.js';

const STYLE = '<style>'
    + '.fit-host { position: relative; width: 200px; height: 100px; }'
    + 'auto-fit-text { display: flex; flex-direction: column; justify-content: center;'
    + ' width: 200px; height: 100px; font-size: 20px; line-height: 1; }'
    + 'auto-fit-text[raised] { justify-content: flex-start; }'
    + '.region { position: absolute; left: 0; width: 200px; }'
    + '</style>';

async function settle() {
    for (let i = 0; i < 4; i++)
        await new Promise(resolve => { requestAnimationFrame(resolve); });
}

describe('AutoFitText avoided regions', () => {
    let host, text, region;

    async function mount({ top, height, display = 'block' }) {
        host = document.createElement('div');
        host.className = 'fit-host';
        host.innerHTML = STYLE
            + `<div class="region" style="top: ${top}px; height: ${height}px;`
            + ` display: ${display}"></div>`
            + '<auto-fit-text avoid=".region"><div>Hello</div></auto-fit-text>';
        document.body.appendChild(host);
        text = host.querySelector('auto-fit-text');
        region = host.querySelector('.region');
        await settle();
    }

    afterEach(() => host.remove());

    it('stays centered when the centered text clears the region', async () => {
        await mount({ top: 80, height: 20 });
        expect(text.hasAttribute('raised')).toBeFalse();
        expect(text.style.fontSize).toBe('20px');
    });

    it('raises the text instead of shrinking it to clear the region', async () => {
        await mount({ top: 50, height: 50 });
        expect(text.hasAttribute('raised')).toBeTrue();
        expect(text.style.fontSize).toBe('20px');
    });

    it('shrinks the text when raising it is not enough', async () => {
        await mount({ top: 15, height: 85 });
        expect(text.hasAttribute('raised')).toBeTrue();
        expect(parseFloat(text.style.fontSize)).toBeLessThan(20);
    });

    it('refits when an avoided region appears', async () => {
        await mount({ top: 50, height: 50, display: 'none' });
        expect(text.hasAttribute('raised')).toBeFalse();
        region.style.display = 'block';
        await settle();
        expect(text.hasAttribute('raised')).toBeTrue();
    });
});
