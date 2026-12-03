import './SettingsWorkspace.js';
import '../../settings/ExtensionSettings.js';
import { trackAvailableUpdates } from '../../../domain/extensions/updateAvailability.js';

describe('Settings navigation badges', () => {
    let panel;
    let workspace;
    const installed = [{ id: 'frame', type: 'cardpart', version: '1.0.0', metadata: {} }];
    const catalog = version => [{ id: 'frame', type: 'cardpart', metadata: { version } }];

    beforeEach(() => {
        trackAvailableUpdates([], []);
        panel = document.createElement('sl-tab-panel');
        workspace = document.createElement('cm-settings-workspace');
        panel.appendChild(workspace);
        document.body.appendChild(panel);
        workspace.renderNav();
    });

    afterEach(() => {
        trackAvailableUpdates([], []);
        panel.remove();
    });

    function extensionsBadge() {
        return workspace.navigation.querySelector(
            '[data-tab-id="cm-extension-settings"] > sl-badge'
        );
    }

    it('counts available extension updates beside the Extensions tab', () => {
        expect(extensionsBadge()).toBeNull();
        trackAvailableUpdates(installed, catalog('1.1.0'));
        expect(extensionsBadge().textContent).toBe('1');
        const item = extensionsBadge().parentElement;
        expect(item.firstChild.textContent).toBe('Extensions');
        trackAvailableUpdates(installed, catalog('1.0.0'));
        expect(extensionsBadge()).toBeNull();
    });

    it('stops updating badges once disconnected', () => {
        workspace.remove();
        trackAvailableUpdates(installed, catalog('1.1.0'));
        expect(extensionsBadge()).toBeNull();
    });
});
