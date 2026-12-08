import { layoutDefaults, normalizeLayout } from './layoutOptions.js';

describe('Workspace layout options', () => {
    it('falls back to defaults for missing or unknown values', () => {
        expect(normalizeLayout(undefined)).toEqual({ ...layoutDefaults });
        expect(normalizeLayout({ uiZoom: '333', paneLayout: 'diagonal' }))
            .toEqual({ ...layoutDefaults });
    });

    it('keeps known zoom and pane layout options', () => {
        const layout = normalizeLayout({ uiZoom: '125', paneLayout: 'list-left' });
        expect(layout.uiZoom).toBe('125');
        expect(layout.paneLayout).toBe('list-left');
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
