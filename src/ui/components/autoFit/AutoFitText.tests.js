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

    it('refits when a font that finished loading changes the text height', async () => {
        await mount({ top: 0, height: 0, display: 'none' });
        expect(text.style.fontSize).toBe('20px');
        text.firstElementChild.style.minHeight = '6em';
        document.fonts.dispatchEvent(new Event('loadingdone'));
        await settle();
        expect(parseFloat(text.style.fontSize)).toBeLessThan(17);
    });

    it('detects empty inline-block symbols intersecting an avoided region', async () => {
        host = document.createElement('div');
        host.className = 'fit-host';
        host.innerHTML = STYLE
            + '<div class="region" style="top: 40px; right: 0; left: auto;'
            + ' width: 30px; height: 20px;"></div>'
            + '<auto-fit-text avoid=".region">'
            + '<div style="text-align: right">A '
            + '<abbr class="sym" style="display: inline-block;'
            + ' width: 20px; height: 20px;"></abbr>'
            + '</div></auto-fit-text>';
        document.body.appendChild(host);
        text = host.querySelector('auto-fit-text');
        region = host.querySelector('.region');
        await settle();

        const symRect = text.querySelector('abbr.sym').getBoundingClientRect();
        const regionRect = region.getBoundingClientRect();
        const overlaps = !(symRect.right < regionRect.left
            || symRect.left > regionRect.right
            || symRect.bottom < regionRect.top
            || symRect.top > regionRect.bottom);
        expect(text.hasAttribute('raised')).toBeTrue();
        expect(overlaps).toBeFalse();
    });
});

describe('AutoFitText content box padding', () => {
    let host, text;

    async function mount({
        paddingBottom = 20, scale = 1, extra = '', lineCount = 5
    } = {}) {
        host = document.createElement('div');
        host.className = 'fit-host';
        if (scale !== 1) host.style.transform = `scale(${scale})`;
        const lines = Array.from(
            { length: lineCount }, (_, i) => `<div>Line ${i + 1}</div>`
        ).join('');
        const boxStyle = `box-sizing: border-box; padding-bottom: ${paddingBottom}px`;
        host.innerHTML = STYLE
            + `<auto-fit-text style="${boxStyle}">`
            + `${extra}<div>${lines}</div></auto-fit-text>`;
        document.body.appendChild(host);
        text = host.querySelector('auto-fit-text');
        await settle();
    }

    afterEach(() => host.remove());

    it('shrinks centered text to fit inside padding-bottom', async () => {
        await mount({ paddingBottom: 20 });
        const box = text.getBoundingClientRect();
        const content = text.firstElementChild.getBoundingClientRect();
        expect(parseFloat(text.style.fontSize)).toBeLessThan(20);
        expect(content.top).toBeGreaterThanOrEqual(box.top - 0.5);
        expect(content.bottom).toBeLessThanOrEqual(box.bottom - 20 + 0.5);
    });

    it('accounts for ancestor CSS scale when checking padding-bottom', async () => {
        await mount({ paddingBottom: 20, scale: 0.5 });
        const box = text.getBoundingClientRect();
        const content = text.firstElementChild.getBoundingClientRect();
        expect(parseFloat(text.style.fontSize)).toBeLessThan(20);
        expect(content.top).toBeGreaterThanOrEqual(box.top - 0.5);
        expect(content.bottom).toBeLessThanOrEqual(box.bottom - 10 + 0.5);
    });

    it('ignores position: absolute children when checking content height', async () => {
        await mount({
            paddingBottom: 0,
            lineCount: 4,
            extra: '<div style="position: absolute; top: -10px; height: 10px">Abs</div>'
        });
        expect(parseFloat(text.style.fontSize)).toBe(20);
    });
});
