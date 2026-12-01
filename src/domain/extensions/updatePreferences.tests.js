import { UpdatePreferences } from './updatePreferences.js';

describe('Extension update preferences', () => {
    function create(stored = '{}') {
        const save = jasmine.createSpy('save').and.resolveTo();
        const preferences = new UpdatePreferences({ load: async () => stored, save });
        return { preferences, save };
    }

    it('checks at startup unless the user turned it off', async () => {
        const { preferences, save } = create();
        await preferences.ready();
        expect(preferences.checkAtStartup).toBeTrue();
        await preferences.setCheckAtStartup(false);
        expect(preferences.checkAtStartup).toBeFalse();
        expect(save.calls.mostRecent().args[0].checkAtStartup).toBeFalse();
    });

    it('checks for application updates unless the user turned it off', async () => {
        const { preferences, save } = create();
        await preferences.ready();
        expect(preferences.checkApplicationAtStartup).toBeTrue();
        await preferences.setCheckApplicationAtStartup(false);
        expect(preferences.checkApplicationAtStartup).toBeFalse();
        expect(preferences.checkAtStartup).toBeTrue();
        expect(save.calls.mostRecent().args[0].checkApplicationAtStartup).toBeFalse();
    });

    it('restores ignored versions and dismissed notices', async () => {
        const { preferences } = create({
            ignored: { frame: '1.2.0' }, dismissed: ['game@2.0.0']
        });
        await preferences.ready();
        expect(preferences.isIgnored('frame', '1.2.0')).toBeTrue();
        expect(preferences.isIgnored('frame', '1.3.0')).toBeFalse();
        expect(preferences.isDismissed('game@2.0.0')).toBeTrue();
        await preferences.dismiss(['game@2.1.0']);
        expect(preferences.isDismissed('game@2.0.0')).toBeFalse();
        await preferences.stopIgnoring('frame');
        expect(preferences.isIgnored('frame', '1.2.0')).toBeFalse();
    });

    it('falls back to defaults when stored preferences are unreadable', async () => {
        const { preferences } = create('not json');
        await preferences.ready();
        expect(preferences.checkAtStartup).toBeTrue();
        expect(preferences.isDismissed('game@2.0.0')).toBeFalse();
    });
});
