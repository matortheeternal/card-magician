import UpdateSettings from './UpdateSettings.js';
import { updatePreferences } from '../../domain/extensions/updatePreferences.js';

describe('Update settings', () => {
    let element;

    beforeEach(async () => {
        spyOn(updatePreferences, 'ready').and.resolveTo();
        spyOnProperty(updatePreferences, 'checkAtStartup').and.returnValue(true);
        element = new UpdateSettings();
        document.body.appendChild(element);
        await new Promise(resolve => { setTimeout(resolve); });
    });

    afterEach(() => element.remove());

    function checkbox() {
        return element.querySelector('[field-id="checkExtensionsAtStartup"] sl-checkbox');
    }

    it('shows the saved extension update preference', () => {
        expect(UpdateSettings.parentId).toBe('cm-application-settings');
        expect(checkbox().checked).toBeTrue();
        expect(element.textContent).toContain('Check for updated extensions on startup');
    });

    it('saves the extension update preference when it changes', async () => {
        const save = spyOn(updatePreferences, 'setCheckAtStartup').and.resolveTo();
        checkbox().checked = false;
        checkbox().dispatchEvent(new CustomEvent('sl-change', { bubbles: true }));
        await new Promise(resolve => { setTimeout(resolve); });
        expect(save).toHaveBeenCalledWith(false);
    });
});
