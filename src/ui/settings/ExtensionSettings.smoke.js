import ExtensionSettings from './ExtensionSettings.js';
import { createExtensionAction } from './extensionActions/actionRegistry.js';
import { planInstallation, removalDependents }
    from '../../domain/extensions/extensionService.js';
import { registryService } from '../../domain/extensions/registryService.js';
import platform from '../../shared/platformAdapter.js';

describe('Extensions browser', () => {
    let element;
    const catalog = [
        { id: 'magic/frame', type: 'cardpart', metadata: {
            author: 'Mator', description: '<img src=x onerror=alert(1)>'
        } },
        { id: 'magic/template', type: 'template', metadata: { label: 'Example' } }
    ];

    beforeEach(async () => {
        spyOn(registryService, 'versions').and.callFake(async id => [
            { version: '0.2.0', state: 'published', size: 100,
                metadata: catalog.find(row => row.id === id)?.metadata ?? {} }
        ]);
        element = new ExtensionSettings();
        spyOn(element, 'load').and.callFake(async () => {
            element.catalog = catalog;
            element.installed = [{ id: 'magic/frame', type: 'cardpart',
                version: '0.1', metadata: catalog[0].metadata }];
            element.updateRows();
        });
        document.body.appendChild(element);
        await Promise.resolve();
        await Promise.resolve();
    });

    afterEach(() => element.remove());

    function leaves() {
        return element.querySelectorAll('ltc-tree-item[data-extension-id]');
    }

    it('filters by source and search and keeps selection in sync', async () => {
        expect(leaves().length).toBe(2);
        element.sourceControl.value = 'installed';
        const change = new Event('change', { bubbles: true });
        element.sourceControl.dispatchEvent(change);
        expect(leaves().length).toBe(1);
        const search = element.querySelector('.extension-search');
        search.value = 'nothing';
        search.dispatchEvent(new Event('input', { bubbles: true }));
        expect(leaves().length).toBe(0);
        expect(element.resultsControl.emptyMessage.textContent)
            .toContain('No matching extensions.');
        expect(element.querySelector('cm-extension-details').textContent)
            .toContain('Select an extension');
    });

    it('keeps filter controls on the settings tab with the source first', () => {
        expect(element.resultsControl.querySelector('ltc-input, ltc-select'))
            .toBeNull();
        expect(element.searchControl.closest('cm-extension-results')).toBeNull();
        expect(element.querySelector('.extension-toolbar').firstElementChild)
            .toBe(element.sourceControl);
        expect(element.countLabel.textContent).toBe('2 extensions');
        expect(element.countLabel.closest('.status-bar').previousElementSibling)
            .toBe(element.resultsControl);
        expect(element.querySelector('.search-and-filters p')).toBeNull();
    });

    it('labels tree items by update, install and new state', () => {
        const badges = id => [...element.querySelectorAll(
            `[data-extension-id="${id}"] ltc-badge`)]
            .map(badge => [badge.color, badge.textContent.trim()]);
        expect(badges('magic/frame')).toEqual([]);
        expect(badges('magic/template')).toEqual([['warning', 'Not installed']]);
        const day = 24 * 60 * 60 * 1000;
        element.catalog = [
            { ...catalog[0], firstPublished: Date.now() - day,
                metadata: { ...catalog[0].metadata, version: '0.2.0' } },
            { ...catalog[1], firstPublished: Date.now() - 8 * day }
        ];
        element.updateRows();
        expect(badges('magic/frame'))
            .toEqual([['primary', 'Update available'], ['success', 'New']]);
        expect(badges('magic/template')).toEqual([['warning', 'Not installed']]);
        expect(element.querySelector('ltc-badge[pill]')).toBeNull();
        expect(element.resultsControl.textContent).not.toContain('installed ');
    });

    it('shows all, out-of-date or not-installed extensions', () => {
        const ids = () => [...leaves()].map(item => item.dataset.extensionId);
        expect(element.stateControl.value).toBe('all');
        element.stateControl.value = 'not-installed';
        element.filterResults();
        expect(ids()).toEqual(['magic/template']);
        expect(element.countLabel.textContent).toBe('Showing 1 / 2 extensions');
        element.stateControl.value = 'out-of-date';
        element.filterResults();
        expect(ids()).toEqual([]);
        element.catalog = [
            { ...catalog[0], metadata: { ...catalog[0].metadata, version: '0.2.0' } },
            catalog[1]
        ];
        element.updateRows();
        expect(ids()).toEqual(['magic/frame']);
    });

    it('reports filtered counts against the selected source', () => {
        element.searchControl.value = 'frame';
        element.filterResults();
        expect(element.countLabel.textContent).toBe('Showing 1 / 2 extensions');
        element.searchControl.value = '';
        element.sourceControl.value = 'installed';
        element.filterResults();
        expect(element.countLabel.textContent).toBe('1 extension');
    });

    it('selects a tree item and updates the detail view through the component event',
       async () => {
           const results = element.resultsControl;
           const item = results.querySelector('[data-extension-id="magic/template"]');
           const changed = new Promise(resolve => {
               results.addEventListener('extension-selection-changed', resolve,
                                        { once: true });
           });
           item.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
           item.click();
           await changed;
           expect(results.selected.id).toBe('magic/template');
           expect(element.detailsControl.extension.id).toBe('magic/template');
           const selected = results.querySelectorAll('ltc-tree-item[selected]');
           expect([...selected].map(entry => entry.dataset.extensionId))
               .toEqual(['magic/template']);
       });

    it('groups results by type and ID segments', () => {
        const results = element.resultsControl;
        const roots = results.querySelectorAll('ltc-tree > ltc-tree-item');
        expect([...roots].map(root => root.dataset.nodeKey))
            .toEqual(['template', 'cardpart']);
        const frame = results.querySelector('[data-extension-id="magic/frame"]');
        const parentGroup = frame.parentTreeItem;
        expect(parentGroup.dataset.nodeKey).toBe('cardpart/magic');
        expect(frame.dataset.nodeKey).toBe('cardpart/magic/frame');
        expect(parentGroup.hasAttribute('expanded')).toBeTrue();
        expect(results.querySelector('ltc-tree').selectionMode).toBe('leaf');
        expect(getComputedStyle(results).overflowY).toBe('auto');
    });

    it('keeps the current release details when filtering preserves selection', () => {
        registryService.versions.calls.reset();
        element.searchControl.value = 'frame';
        element.filterResults();
        element.filterResults();
        expect(registryService.versions).not.toHaveBeenCalled();
        expect(element.detailsControl.versions[0].version).toBe('0.2.0');
    });

    it('ignores release responses from an older selection', async () => {
        const pending = new Map();
        registryService.versions.and.callFake(id => new Promise(resolve => {
            pending.set(id, resolve);
        }));
        const details = element.detailsControl;
        const first = details.show(catalog[0]);
        const second = details.show(catalog[1]);
        pending.get(catalog[1].id)([]);
        await second;
        pending.get(catalog[0].id)([
            { version: '9.0.0', state: 'published', metadata: {} }
        ]);
        await first;
        expect(details.extension.id).toBe(catalog[1].id);
        expect(details.versions).toEqual([]);
        expect(details.model.loading).toBeFalse();
    });

    describe('Narrow layout', () => {
        function visibility(selector) {
            return getComputedStyle(element.querySelector(selector)).visibility;
        }

        async function settle() {
            const animations = element.getAnimations({ subtree: true });
            await Promise.all(animations.map(animation => animation.finished));
        }

        it('keeps both panes and labelled buttons when wide', () => {
            element.style.width = '60rem';
            const label = element.refreshControl.querySelector('.button-label');
            expect(getComputedStyle(label).position).toBe('static');
            const icon = element.refreshControl.querySelector('ltc-icon');
            expect(parseFloat(getComputedStyle(icon).fontSize)).toBeGreaterThan(
                parseFloat(getComputedStyle(element.refreshControl).fontSize));
            expect(visibility('.extension-results-pane')).toBe('visible');
            expect(visibility('.extension-detail-pane')).toBe('visible');
            expect(getComputedStyle(element.querySelector('.extension-back')).display)
                .toBe('none');
        });

        it('shows one pane at a time before the buttons lose their labels', async () => {
            element.style.width = '50rem';
            await settle();
            const label = element.refreshControl.querySelector('.button-label');
            expect(getComputedStyle(label).position).toBe('static');
            expect(visibility('.extension-results-pane')).toBe('visible');
            expect(visibility('.extension-detail-pane')).toBe('hidden');
        });

        it('slides details over the tree and returns with back', async () => {
            element.style.width = '30rem';
            await settle();
            expect(visibility('.extension-results-pane')).toBe('visible');
            expect(visibility('.extension-detail-pane')).toBe('hidden');
            const item = element.querySelector('[data-extension-id="magic/template"]');
            element.resultsControl.selectItem(item);
            expect(element.detailsControl.extension.id).toBe('magic/template');
            const pane = element.querySelector('.extension-detail-pane');
            expect(pane.getAnimations().length).toBeGreaterThan(0);
            await settle();
            expect(getComputedStyle(pane).transform).toBe('none');
            expect(visibility('.extension-results-pane')).toBe('hidden');
            expect(visibility('.extension-detail-pane')).toBe('visible');
            element.querySelector('.extension-back').click();
            await settle();
            expect(visibility('.extension-results-pane')).toBe('visible');
            expect(visibility('.extension-detail-pane')).toBe('hidden');
        });

        it('puts search beneath square icon-only buttons', () => {
            element.style.width = '30rem';
            const search = element.searchControl.getBoundingClientRect();
            const source = element.sourceControl.getBoundingClientRect();
            const refresh = element.refreshControl.getBoundingClientRect();
            expect(search.top).toBeGreaterThan(source.bottom - 1);
            expect(refresh.bottom).toBeLessThan(search.top + 1);
            expect(refresh.width).toBeCloseTo(refresh.height, 0);
            const label = element.refreshControl.querySelector('.button-label');
            expect(getComputedStyle(label).clipPath).toBe('inset(50%)');
            expect(label.textContent).toBe('Refresh');
        });
    });

    it('installs a local package from the toolbar after refresh', () => {
        const install = jasmine.createSpy('install-package');
        spyOn(window.actions, 'get').withArgs('install-package').and.returnValue(install);
        const button = element.querySelector('[data-click-action="install-package"]');
        expect(button.previousElementSibling).toBe(element.refreshControl);
        button.click();
        expect(install).toHaveBeenCalled();
    });

    it('reviews every available update from the toolbar', async () => {
        const review = jasmine.createSpy('review-extension-updates').and.resolveTo();
        spyOn(window.actions, 'get').withArgs('review-extension-updates')
            .and.returnValue(review);
        expect(element.updateAllControl.disabled).toBeTrue();
        element.catalog = [
            { ...catalog[0], metadata: { ...catalog[0].metadata, version: '0.2.0' } },
            catalog[1]
        ];
        element.updateRows();
        expect(element.updateAllControl.disabled).toBeFalse();
        expect(element.updateAllControl.textContent).toContain('Update all (1)');
        await element.reviewUpdates();
        expect(review).toHaveBeenCalled();
    });

    it('reports an action failure', async () => {
        spyOn(element, 'getAction').and.returnValue({
            execute: async () => { throw new Error('Download failed'); }
        });
        spyOn(element, 'refreshInstalled').and.resolveTo();
        const alert = spyOn(dialog, 'alert').and.resolveTo();
        await element.perform({ action: 'install' });
        expect(alert).toHaveBeenCalledWith('Download failed',
                                           { title: 'Extension change failed' });
        expect(element.statusLabel.textContent).toBe('');
    });

    it('does not report success after a cancelled action', async () => {
        spyOn(element, 'getAction').and.returnValue({ execute: async () => false });
        spyOn(element, 'refreshInstalled').and.resolveTo();
        await element.perform({ action: 'remove' });
        expect(element.statusLabel.textContent).toBe('');
    });

    it('allows filtering and selection while refreshing the catalog', async () => {
        element.load.and.callThrough();
        spyOn(element, 'loadInstalled').and.resolveTo();
        let finish;
        spyOn(registryService, 'catalog').and.returnValue(new Promise(resolve => {
            finish = resolve;
        }));
        const loading = element.load(true);
        await Promise.resolve();
        expect(element.loading).toBeTrue();
        element.resultsControl.selectExtension('magic/template');
        expect(element.selected.id).toBe('magic/template');
        finish(catalog);
        await loading;
        expect(element.loading).toBeFalse();
    });

    it('keeps installed results usable when catalog loading fails', async () => {
        element.load.and.callThrough();
        spyOn(element, 'loadInstalled').and.callFake(async () => {
            element.catalog = [];
            element.updateRows();
        });
        spyOn(registryService, 'catalog').and.rejectWith(new Error('Offline'));
        await element.load(true);
        expect(element.resultsControl.rows.map(row => row.id)).toEqual(['magic/frame']);
        const results = element.resultsControl;
        expect(results.emptyMessage.textContent)
            .toContain('registry could not be reached');
        const area = results.getBoundingClientRect();
        const prompt = results.emptyMessage.querySelector('h2').getBoundingClientRect();
        expect(prompt.top - area.top).toBeCloseTo(area.bottom - prompt.bottom, -1);
        expect(prompt.left - area.left).toBeCloseTo(area.right - prompt.right, -1);
        element.sourceControl.value = 'installed';
        element.filterResults();
        expect(results.emptyMessage).toBeNull();
        expect(leaves().length).toBe(1);
    });

    describe('Download', () => {
        const releases = [{ version: '0.2.0', state: 'published', metadata: {} }];

        function downloadAction() {
            return createExtensionAction('download', {
                row: catalog[0], releases, onStatus: jasmine.createSpy('status')
            });
        }

        it('saves the selected release to the chosen file', async () => {
            const save = spyOn(platform, 'saveSingleFileDialog')
                .and.resolveTo('/tmp/frame.cmpkg');
            const download = spyOn(platform, 'downloadRegistryExtension').and.resolveTo();
            const action = downloadAction();
            expect(await action.execute()).toBeTrue();
            expect(save.calls.mostRecent().args[1]).toBe('magic-frame-0.2.0.cmpkg');
            expect(save.calls.mostRecent().args[2][0].extensions).toEqual(['cmpkg']);
            expect(download)
                .toHaveBeenCalledWith('magic/frame', '0.2.0', '/tmp/frame.cmpkg');
            expect(action.onStatus).toHaveBeenCalledWith('Downloading magic/frame…');
            expect(action.completionMessage).toBe('Saved /tmp/frame.cmpkg');
        });

        it('saves a specific requested version', async () => {
            spyOn(platform, 'saveSingleFileDialog').and.resolveTo('/tmp/old.cmpkg');
            const download = spyOn(platform, 'downloadRegistryExtension').and.resolveTo();
            const action = createExtensionAction('download', {
                row: catalog[0],
                releases: [...releases, { version: '0.1.0', state: 'published' }],
                version: '0.1.0',
                onStatus: () => {}
            });
            expect(await action.execute()).toBeTrue();
            expect(download)
                .toHaveBeenCalledWith('magic/frame', '0.1.0', '/tmp/old.cmpkg');
        });

        it('does nothing when the save dialog is cancelled', async () => {
            spyOn(platform, 'saveSingleFileDialog').and.resolveTo(undefined);
            const download = spyOn(platform, 'downloadRegistryExtension');
            expect(await downloadAction().execute()).toBeFalse();
            expect(download).not.toHaveBeenCalled();
        });

        it('offers the button only when a release is available', async () => {
            const details = element.detailsControl;
            const action = spyOn(element, 'perform');
            details.querySelector('[data-click-action="download"]').click();
            expect(action).toHaveBeenCalledWith({ action: 'download' });
            registryService.versions.and.resolveTo([]);
            await details.show(catalog[1]);
            expect(details.querySelector('[data-click-action="download"]')).toBeNull();
        });
    });

    describe('Relations', () => {
        const addon = { id: 'magic/addon', type: 'cardpart', metadata: {
            label: 'Addon', dependencies: { 'magic/frame': '^0.1', 'magic/missing': '*' }
        } };
        const addonReleases = [
            { version: '1.0.0', state: 'published', metadata: addon.metadata },
            { version: '0.9.0', state: 'revoked', metadata: addon.metadata }
        ];

        async function select(id) {
            element.resultsControl.selectExtension(id);
            await new Promise(resolve => {
                setTimeout(resolve);
            });
        }

        function tabLabels() {
            const tabs = element.detailsControl.querySelectorAll('ltc-tab');
            return [...tabs].map(tab => tab.textContent.trim());
        }

        function panel(name) {
            return element.detailsControl.querySelector(`ltc-view[value="${name}"]`);
        }

        beforeEach(async () => {
            registryService.versions.and.callFake(async id => {
                return id === addon.id ? addonReleases : [];
            });
            element.catalog = [...catalog, addon];
            element.updateRows();
            await select(addon.id);
        });

        it('counts dependencies, dependents and versions in the tabs', () => {
            expect(tabLabels()).toEqual([
                'Overview', 'Dependencies (2)', 'Dependents (0)', 'Versions (2)'
            ]);
        });

        it('lists dependencies with their installation status', () => {
            const rows = panel('dependencies').querySelectorAll('tbody tr');
            const summary = [...rows].map(row => [
                row.querySelector('td').textContent.trim(),
                row.querySelector('ltc-badge').textContent.trim()
            ]);
            expect(summary).toEqual([
                ['magic/frame', 'Installed'],
                ['magic/missing', 'Unavailable']
            ]);
            expect(panel('dependencies').querySelectorAll('[data-click-action="reveal"]')
                .length).toBe(1);
        });

        it('lists the extensions that depend on the selected one', async () => {
            await select('magic/frame');
            const link = panel('dependents').querySelector('[data-extension-id]');
            expect(link.dataset.extensionId).toBe(addon.id);
        });

        it('reveals a linked extension even when filters hide it', async () => {
            element.searchControl.value = 'addon';
            element.filterResults();
            panel('dependencies').querySelector('[data-click-action="reveal"]').click();
            expect(element.searchControl.value).toBe('');
            expect(element.selected.id).toBe('magic/frame');
        });

        it('downloads a specific published version', () => {
            const perform = spyOn(element, 'perform');
            const buttons = panel('versions')
                .querySelectorAll('ltc-button[variant="icon"]');
            const versions = [...buttons].map(button => button.dataset.version);
            expect(versions).toEqual(['1.0.0']);
            buttons[0].click();
            expect(perform)
                .toHaveBeenCalledWith({ action: 'download', version: '1.0.0' });
        });

        it('keeps the active tab when the details re-render', async () => {
            const tabs = element.detailsControl.querySelector('ltc-tabs');
            tabs.value = 'versions';
            element.detailsControl.render();
            const active = element.detailsControl.querySelector('ltc-tab[active]');
            expect(active.value).toBe('versions');
        });
    });

    it('cancels a dependency installation before applying any changes', async () => {
        const confirm = spyOn(dialog, 'confirm').and.resolveTo(false);
        const progress = jasmine.createSpy('progress');
        const action = createExtensionAction('install', {
            row: catalog[1], catalog, installed: element.installed,
            onProgress: progress,
            releases: [{ version: '0.2.0', state: 'published', metadata: {
                dependencies: { 'magic/frame': '^0.2' }
            } }]
        });
        expect(await action.execute()).toBeFalse();
        expect(confirm.calls.mostRecent().args[0]).toContain('magic/frame 0.2.0');
        expect(confirm.calls.mostRecent().args[0]).toContain('magic/template 0.2.0');
        expect(progress).not.toHaveBeenCalled();
    });

    it('plans dependencies first and blocks missing requirements', async () => {
        const dependency = { id: 'frame', type: 'cardpart', metadata: {} };
        const target = { id: 'template', type: 'template', metadata: {} };
        registryService.versions.and.resolveTo([
            { version: '0.1.0', state: 'published', metadata: {} }
        ]);
        const release = { version: '0.1.0', metadata: {
            dependencies: { frame: '^0.1' }
        } };
        const plan = await planInstallation(target, release, [], [dependency, target]);
        expect(plan.map(entry => entry.row.id)).toEqual(['frame', 'template']);
        await expectAsync(planInstallation(target, release, [], [target]))
            .toBeRejectedWithError('Required extension unavailable: frame ^0.1');
        expect(removalDependents({ id: 'frame', installed: {} }, [{
            id: 'template', metadata: release.metadata
        }]).length).toBe(1);
    });

    it('blocks uninstalling a required extension before asking to confirm', async () => {
        const confirm = spyOn(dialog, 'confirm').and.resolveTo(true);
        const action = createExtensionAction('remove', {
            row: catalog[0], installed: [...element.installed, {
                id: 'magic/template', metadata: { card: ['magic/frame'] }
            }]
        });
        await expectAsync(action.execute())
            .toBeRejectedWithError('Required by: magic/template');
        expect(confirm).not.toHaveBeenCalled();
    });

    it('blocks an upgrade that breaks an installed dependent', async () => {
        const frame = { id: 'frame', type: 'cardpart', metadata: {} };
        const target = { id: 'template', type: 'template', metadata: {} };
        registryService.versions.and.resolveTo([
            { version: '2.0.0', state: 'published', metadata: {} }
        ]);
        const installed = [
            { id: 'frame', version: '1.0.0', metadata: {} },
            { id: 'other', version: '1.0.0', metadata: {
                dependencies: { frame: '^1.0' }
            } }
        ];
        const release = { version: '1.0.0', metadata: {
            dependencies: { frame: '^2.0' }
        } };
        await expectAsync(planInstallation(target, release, installed, [frame, target]))
            .toBeRejectedWithError('other requires frame ^1.0, '
                + 'which 2.0.0 does not satisfy');
        installed[1].metadata.dependencies.frame = '>=1.0';
        const plan = await planInstallation(target, release, installed, [frame, target]);
        expect(plan.map(entry => entry.row.id)).toEqual(['frame', 'template']);
    });

    it('shows update and uninstall actions for installed extensions', () => {
        const details = element.querySelector('cm-extension-details');
        expect(details.querySelector('[data-click-action="install"]').textContent)
            .toContain('Update');
        expect(details.querySelector('[data-click-action="remove"]').textContent.trim())
            .toBe('Uninstall');
        expect(details.querySelector('img')).toBeNull();
        const action = spyOn(element, 'perform');
        details.querySelector('[data-click-action="install"]').click();
        expect(action).toHaveBeenCalledWith({ action: 'install' });
    });

    describe('Details', () => {
        it('summarizes version and registry dates in the header', async () => {
            const day = 24 * 60 * 60 * 1000;
            const details = element.detailsControl;
            await details.show({ ...catalog[1], updated: Date.now() - 3 * day,
                firstPublished: Date.now() - 20 * day });
            const header = details.querySelector('header');
            expect(header.querySelector('h3').textContent.replace(/\s+/g, ' ').trim())
                .toBe('Example');
            const summary = header.querySelector('p').textContent.replace(/\s+/g, ' ');
            expect(summary.trim())
                .toBe('0.2.0 • Updated 3 days ago • Released 3 weeks ago');
            const times = [...header.querySelectorAll('time')];
            expect(times.map(time => time.title)).not.toContain('');
            expect(new Date(times[0].dateTime).getTime())
                .toBeCloseTo(Date.now() - 3 * day, -5);
            const released = Date.now() - 2 * day;
            await details.show({ ...catalog[1], updated: released,
                firstPublished: released });
            expect(details.querySelector('header p').textContent.replace(/\s+/g, ' ')
                .trim()).toBe('0.2.0 • Released 2 days ago');
            const headerStyle = property => parseFloat(getComputedStyle(
                details.querySelector(`header ${property}`)).fontSize);
            const root = getComputedStyle(document.documentElement);
            const rootSize = parseFloat(root.fontSize);
            expect(headerStyle('h3')).toBe(1.5 * rootSize);
            expect(headerStyle('p')).toBe(rootSize);
            registryService.versions.and.resolveTo([]);
            await details.show({ id: 'local', type: 'game', metadata: {},
                installed: { version: '0.1' } });
            expect(values().get('Unique ID')).toBe('local');
            expect(details.querySelector('header p').textContent.trim()).toBe('0.1');
        });

        function values() {
            const result = new Map();
            for (const term of element.detailsControl.querySelectorAll('dt')) {
                const value = term.nextElementSibling.textContent.trim();
                result.set(term.textContent.trim(), value);
            }
            return result;
        }

        it('renders field values and omits absent optional metadata', async () => {
            const installed = values();
            expect(installed.get('Unique ID')).toBe('magic/frame');
            expect(installed.get('Type')).toBe('cardpart');
            expect(installed.get('Author')).toBe('Mator');
            expect(installed.get('Installed version')).toBe('0.1');
            expect(installed.get('Available version')).toBe('0.2.0');
            expect(installed.get('Download size')).toBe('1 KiB');
            expect(installed.has('Game')).toBeFalse();
            await element.detailsControl.show(catalog[1]);
            const available = values();
            expect(available.get('Installed version')).toBe('Not installed');
            expect(available.has('Author')).toBeFalse();
            expect(element.detailsControl.querySelector('[data-click-action="install"]')
                .textContent.trim()).toBe('Install');
        });

        it('supports author arrays and uninstalling a local extension', async () => {
            registryService.versions.and.resolveTo([]);
            await element.detailsControl.show({
                id: 'local-template', type: 'template', metadata: {
                    authors: ['Mator', 'Aanginer'], gameId: 'magic'
                }, installed: { version: '0.1' }
            });
            const fields = values();
            expect(fields.get('Author')).toBe('Mator, Aanginer');
            expect(fields.get('Game')).toBe('magic');
            expect(fields.get('Available version')).toBe('No compatible release');
            expect(fields.has('Download size')).toBeFalse();
            expect(element.detailsControl.querySelector('[data-click-action="remove"]')
                .textContent.trim()).toBe('Uninstall');
        });

        it('shows a revocation warning without install actions', async () => {
            registryService.versions.and.resolveTo([
                { version: '0.1.0', state: 'revoked', metadata: {} }
            ]);
            const details = element.detailsControl;
            await details.show(element.selected);
            expect(details.querySelector('.extension-warning').textContent)
                .toContain('revoked');
            expect(details.querySelector('[data-click-action="install"]')).toBeNull();
            expect(values().has('Download size')).toBeFalse();
        });

        it('replaces the loading message with escaped error text', async () => {
            let fail;
            registryService.versions.and.returnValue(new Promise((resolve, reject) => {
                fail = reject;
            }));
            const details = element.detailsControl;
            const pending = details.show(catalog[1]);
            expect(details.querySelector('[role="status"]').textContent)
                .toContain('Loading releases');
            fail(new Error('<b>Connection failed</b>'));
            await pending;
            expect(details.querySelector('[role="status"]')).toBeNull();
            expect(details.querySelector('[role="alert"]').textContent)
                .toBe('<b>Connection failed</b>');
            expect(details.querySelector('b')).toBeNull();
        });
    });
});
