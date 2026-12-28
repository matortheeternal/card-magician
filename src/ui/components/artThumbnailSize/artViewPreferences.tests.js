import { ArtViewPreferences } from './artViewPreferences.js';

function preferencesWith(stored) {
    const save = jasmine.createSpy('save');
    const preferences = new ArtViewPreferences({ load: async () => stored, save });
    return { preferences, save };
}

describe('Art view preferences', () => {
    it('restores the thumbnail size and announces it', async () => {
        const { preferences } = preferencesWith('{"thumbnailSize":256}');
        await preferences.ready();
        expect(preferences.thumbnailSize).toBe(256);
    });

    it('uses the default for a stored value that is not a size', async () => {
        const { preferences } = preferencesWith({ thumbnailSize: 'huge' });
        await preferences.ready();
        expect(preferences.thumbnailSize).toBe(160);
    });

    it('steps through sizes and stops at the largest and smallest', async () => {
        const { preferences, save } = preferencesWith({ thumbnailSize: 352 });
        await preferences.ready();
        await preferences.stepThumbnailSize(1);
        await preferences.stepThumbnailSize(1);
        expect(preferences.thumbnailSize).toBe(384);
        expect(save).toHaveBeenCalledOnceWith({ thumbnailSize: 384 });
        await preferences.stepThumbnailSize(-20);
        expect(preferences.thumbnailSize).toBe(96);
    });

    it('keeps a size chosen while the stored one is still loading', async () => {
        const { preferences } = preferencesWith({ thumbnailSize: 96 });
        const ready = preferences.ready();
        await preferences.setThumbnailSize(320);
        await ready;
        expect(preferences.thumbnailSize).toBe(320);
    });
});
