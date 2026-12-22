import { lensSearchPage } from './reverseImageSearch.js';

describe('Reverse image search', () => {
    it('builds a page that posts the image to Google Lens', () => {
        const page = lensSearchPage('QUJD');
        expect(page).toContain('atob(\'QUJD\')');
        expect(page).toContain('name="encoded_image"');
        expect(page).toContain('https://lens.google.com/v3/upload?ep=ccm&s=&st=');
        expect(page).toContain('enctype="multipart/form-data"');
    });
});
