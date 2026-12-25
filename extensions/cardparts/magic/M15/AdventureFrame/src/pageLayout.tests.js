import { computePageLayout, pageTabs, resolvePageLayout } from './pageLayout.js';

describe('Adventure page layouts', () => {
    it('recognizes omens and prepared cards', () => {
        const prepared = { isPrepared: () => true, adventure: { subType: '' } };
        const omen = { isPrepared: () => false, adventure: { subType: 'Omen' } };
        const adventure = { adventure: { subType: 'Adventure' } };
        expect(computePageLayout(prepared)).toBe('prepared');
        expect(computePageLayout(omen)).toBe('omen');
        expect(computePageLayout(adventure)).toBe('adventure');
        expect(computePageLayout({})).toBe('adventure');
    });

    it('uses the page style and order of the card only in the custom layout', () => {
        const card = { pageStyle: 'name_flat', reversePages: true };
        expect(resolvePageLayout({ ...card, pageLayout: 'custom' }))
            .toEqual({ pageStyle: 'name_flat', isReversed: true });
        expect(resolvePageLayout({ ...card, pageLayout: 'omen' }))
            .toEqual({ pageStyle: 'name_and_type_omen', isReversed: false });
        expect(resolvePageLayout({ ...card, pageLayout: 'prepared' }))
            .toEqual({ pageStyle: 'prepared', isReversed: true });
        expect(resolvePageLayout({ pageLayout: 'custom' }))
            .toEqual({ pageStyle: 'name_and_type', isReversed: false });
    });

    it('draws the pages of a book for every layout', () => {
        expect(pageTabs({ pageLayout: 'prepared' })).toBe('name_and_type');
        expect(pageTabs({ pageLayout: 'custom', pageStyle: 'blank' })).toBe('blank');
    });
});
