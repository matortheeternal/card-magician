import { importCard } from './importMse.js';
import { useGame } from '../../../shared/testing/gameFixture.js';

async function importWatermarked(stylesheet, fields) {
    const failures = [];
    const mseCard = { name: 'Test', stylesheet, ...fields };
    const card = await importCard({ stylesheet }, mseCard, {},
                                  error => failures.push(error.message));
    expect(failures).toEqual([]);
    return card.front;
}

async function importWatermark(watermark) {
    const face = await importWatermarked('m15-altered', { watermark });
    return face.watermark;
}

describe('MSE watermark import', () => {
    useGame('magic');

    it('imports mana symbol variants as mana watermarks', async () => {
        expect(await importWatermark('mana symbol white')).toBe('mana/w');
        expect(await importWatermark('mana symbol hi res blue')).toBe('mana/u');
        expect(await importWatermark('transparent mana symbol old colorless'))
            .toBe('mana/c');
    });

    it('imports each guild symbol style into its own group', async () => {
        const guild = 'The Boros Legion (R/W)';
        expect(await importWatermark(`guild symbol ${guild}`)).toBe('ravnica/wr');
        expect(await importWatermark(`guild symbol originals ${guild}`))
            .toBe('og-ravnica/wr');
        expect(await importWatermark(`guild symbol ancients ${guild}`))
            .toBe('ancient-ravnica/wr');
    });

    it('imports named symbols from other groups', async () => {
        expect(await importWatermark('xander hybrid mana G/W')).toBe('mana-pair/wg');
        expect(await importWatermark('clan symbol The Temur Frontier (GUR)'))
            .toBe('tarkir/temur');
        expect(await importWatermark('brood symbol Ojutai\'s Brood (WU)'))
            .toBe('tarkir/ojutai');
        expect(await importWatermark('family symbol Obscura (WUB)'))
            .toBe('capenna/obscura');
        expect(await importWatermark('alara symbols colored Naya')).toBe('alara/naya');
        expect(await importWatermark('college symbols Quandrix'))
            .toBe('strixhaven/quandrix');
        expect(await importWatermark('other magic symbols theros poleis akros'))
            .toBe('theros/akros');
        expect(await importWatermark('other magic symbols story spotlight'))
            .toBe('other/planeswalker');
    });

    it('imports no watermark for none', async () => {
        expect(await importWatermark('none')).toBeNull();
    });

    it('warns and skips watermarks without an equivalent', async () => {
        const warn = spyOn(log('import'), 'warn');
        expect(await importWatermark('custom watermark one')).toBeUndefined();
        const skipped = jasmine.stringContaining('custom watermark one');
        expect(warn).toHaveBeenCalledWith(skipped);
    });

    it('imports the second watermark onto the second half', async () => {
        const face = await importWatermarked('m15-aftermath', {
            name_2: 'After', watermark: 'mana symbol red', watermark_2: 'mana symbol blue'
        });
        expect(face.top.watermark).toBe('mana/r');
        expect(face.bottom.watermark).toBe('mana/u');
    });
});
