import { layoutDefaults, normalizeLayout } from './layoutOptions.js';

describe('Workspace layout options', () => {
    it('falls back to defaults for missing or unknown values', () => {
        expect(normalizeLayout(undefined)).toEqual({ ...layoutDefaults });
        expect(normalizeLayout({ uiZoom: '333' }))
            .toEqual({ ...layoutDefaults });
    });

    it('keeps known zoom options', () => {
        expect(normalizeLayout({ uiZoom: '125' }).uiZoom).toBe('125');
    });

    it('treats an empty card zoom as automatic sizing', () => {
        expect(normalizeLayout({ cardZoom: '' }).cardZoom).toBeNull();
        expect(normalizeLayout({ cardZoom: null }).cardZoom).toBeNull();
        expect(normalizeLayout({ cardZoom: 'big' }).cardZoom).toBeNull();
    });

    it('rounds and clamps the card zoom to its range', () => {
        expect(normalizeLayout({ cardZoom: '137.6' }).cardZoom).toBe(138);
        expect(normalizeLayout({ cardZoom: 10 }).cardZoom).toBe(50);
        expect(normalizeLayout({ cardZoom: 900 }).cardZoom).toBe(300);
    });
});
