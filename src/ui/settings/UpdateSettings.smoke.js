import UpdateSettings from './UpdateSettings.js';
import { updatePreferences } from '../../domain/extensions/updatePreferences.js';

describe('Update settings', () => {
    let element;

    beforeEach(async () => {
        spyOn(updatePreferences, 'ready').and.resolveTo();
        spyOnProperty(updatePreferences, 'checkAtStartup').and.returnValue(true);
        spyOnProperty(updatePreferences, 'checkApplicationAtStartup')
            .and.returnValue(true);
        element = new UpdateSettings();
        document.body.appendChild(element);
        await new Promise(resolve => { setTimeout(resolve); });
    });

    afterEach(() => element.remove());

    function control(fieldId = 'checkExtensionsAtStartup') {
        return element.querySelector(`[field-id="${fieldId}"] sl-switch`);
    }

    async function toggleOff(fieldId) {
        control(fieldId).checked = false;
        control(fieldId).dispatchEvent(new CustomEvent('sl-change', { bubbles: true }));
        await new Promise(resolve => { setTimeout(resolve); });
    }

    it('shows the saved extension update preference', () => {
        expect(UpdateSettings.parentId).toBe('cm-application-settings');
        expect(control().checked).toBeTrue();
        expect(control().size).toBe('large');
        expect(element.textContent).toContain('Check for updated extensions on startup');
    });

    it('saves the extension update preference when it changes', async () => {
        const save = spyOn(updatePreferences, 'setCheckAtStartup').and.resolveTo();
        await toggleOff('checkExtensionsAtStartup');
        expect(save).toHaveBeenCalledWith(false);
    });

    it('saves the application update preference when it changes', async () => {
        const save = spyOn(updatePreferences, 'setCheckApplicationAtStartup')
            .and.resolveTo();
        const extensions = spyOn(updatePreferences, 'setCheckAtStartup').and.resolveTo();
        expect(control('checkAppUpdatesAtStartup').checked).toBeTrue();
        await toggleOff('checkAppUpdatesAtStartup');
        expect(save).toHaveBeenCalledWith(false);
        expect(extensions).not.toHaveBeenCalled();
    });
});
