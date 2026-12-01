import './UpdateExtensionsModal.js';
import ExtensionUpdate from '../../../domain/extensions/ExtensionUpdate.js';
import platform from '../../../shared/platformAdapter.js';
import { registryService } from '../../../domain/extensions/registryService.js';
import ExtensionUpdateChange from './ExtensionUpdateChange.js';
import { hideLoading } from '../../systems/loadingService.js';
import { updatePreferences } from '../../../domain/extensions/updatePreferences.js';

describe('Extension update modal', () => {
    let modal;
    const installed = [
        { id: 'magic', type: 'game', version: '1.0.0', metadata: {} },
        { id: 'magic/frame', type: 'cardpart', version: '1.0.0', metadata: {} }
    ];
    const catalog = [
        { id: 'magic', type: 'game', metadata: { version: '2.0.0' } },
        { id: 'magic/frame', type: 'cardpart', metadata: { version: '1.1.0' } },
        { id: 'magic/art', type: 'cardpart', metadata: { version: '0.3.0' } }
    ];

    function row(id) {
        const entry = catalog.find(extension => extension.id === id);
        return { ...entry, installed: installed.find(local => local.id === id) };
    }

    function release(version, dependencies = {}) {
        return { version, state: 'published', metadata: { dependencies } };
    }

    beforeEach(() => {
        modal = document.createElement('cm-update-extensions-modal');
        modal.data = { installed, catalog, updates: [
            new ExtensionUpdate(row('magic/art'), release('0.3.0'),
                                { requiredBy: ['magic/frame'] }),
            new ExtensionUpdate(row('magic/frame'), release('1.1.0'), {
                requested: true
            }),
            new ExtensionUpdate(row('magic'), null, {
                error: new Error('template requires magic ^1.0')
            })
        ] };
        document.body.appendChild(modal);
    });

    afterEach(() => modal.remove());

    function rows() {
        return [...modal.querySelectorAll('article')].map(article => [
            article.querySelector('strong').textContent,
            article.querySelector('small').textContent,
            [...article.querySelectorAll('sl-badge')].map(badge => badge.textContent),
            article.querySelector('sl-checkbox').checked,
            article.querySelector('sl-checkbox').disabled
        ]);
    }

    it('lists requested, required and incompatible updates', () => {
        expect(rows()).toEqual([
            ['magic', '1.0.0', ['Incompatible'], false, true],
            ['magic/art', '0.3.0', ['Required by magic/frame'], true, true],
            ['magic/frame', '1.0.0 → 1.1.0', [], true, false]
        ]);
        expect(modal.applyButton.textContent).toBe('Update selected (1)');
        expect(modal.summary.textContent).toContain('Required: 1');
        expect(modal.summary.textContent).toContain('Incompatible: 1');
        expect(modal.querySelector('article[title*="template requires"]'))
            .not.toBeNull();
    });

    it('replans the selected updates and installs them before reloading', async () => {
        spyOn(registryService, 'versions').and.callFake(async id => ({
            'magic/frame': [release('1.1.0', { 'magic/art': '^0.3' })],
            'magic/art': [release('0.3.0')]
        })[id] ?? []);
        const install = spyOn(platform, 'installRegistryExtension').and.resolveTo();
        const reload = spyOn(platform, 'reloadApp');
        await modal.apply();
        hideLoading();
        expect(install.calls.allArgs()).toEqual([
            ['magic/art', 'cardpart', '0.3.0'],
            ['magic/frame', 'cardpart', '1.1.0']
        ]);
        expect(reload).toHaveBeenCalled();
    });

    it('labels major updates', () => {
        const update = new ExtensionUpdate(row('magic'), release('2.0.0'), {
            requested: true
        });
        modal.changeList.changes = [new ExtensionUpdateChange(update)];
        expect(modal.querySelector('article sl-badge[variant="warning"]').textContent)
            .toBe('Major update');
    });

    it('ignores and restores a version of a requested update', async () => {
        const ignore = spyOn(updatePreferences, 'ignore').and.resolveTo();
        const stop = spyOn(updatePreferences, 'stopIgnoring').and.resolveTo();
        const toggle = () => modal.querySelector('[data-click-action="toggle-ignored"]');
        expect(modal.querySelectorAll('[data-click-action="toggle-ignored"]').length)
            .toBe(1);
        await toggle().updateComplete;
        toggle().click();
        await Promise.resolve();
        expect(ignore).toHaveBeenCalledWith('magic/frame', '1.1.0');
        expect(rows()[2]).toEqual(
            ['magic/frame', '1.0.0 → 1.1.0', ['Ignored'], false, false]
        );
        expect(modal.applyButton.disabled).toBeTrue();
        await toggle().updateComplete;
        toggle().click();
        await Promise.resolve();
        expect(stop).toHaveBeenCalledWith('magic/frame');
        expect(rows()[2][3]).toBeTrue();
    });
});
