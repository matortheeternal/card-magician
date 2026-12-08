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
});
