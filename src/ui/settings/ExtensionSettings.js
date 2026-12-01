import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import { executeAction } from '../systems/actionSystem.js';
import { registryService } from '../../domain/extensions/registryService.js';
import {
    isOutOfDate, mergeExtensions
} from '../../domain/extensions/extensionMetadata.js';
import { installedExtensions } from '../../domain/extensions/extensionService.js';
import { createExtensionAction } from './extensionActions/actionRegistry.js';
import {
    knownUpdateCount, onKnownUpdatesChanged, trackAvailableUpdates
} from '../../domain/extensions/updateAvailability.js';
import '../components/extensionResults/ExtensionResults.js';
import '../components/extensionDetails/ExtensionDetails.js';

const L = localize('extensions');

function extensionCount(count) {
    return count === 1 ? L`1 extension` : L`${count} extensions`;
}

export default class ExtensionSettings extends CardMagicianSettings {
    static id = 'cm-extension-settings';
    static label = L`Extensions`;
    static parentId = 'cm-application-settings';
    static groupWeight = 8;

    static async search() {
        return [];
    }

    static badge() {
        return knownUpdateCount() || null;
    }

    static watchBadge(callback) {
        return onKnownUpdatesChanged(callback);
    }

    catalog = [];
    installed = [];
    rows = [];
    warnings = [];
    loading = false;

    bind() {
        this.on('sl-input', () => this.filterResults());
        this.on('sl-change', () => this.filterResults());
        this.on('extension-selection-changed', () => this.showSelectedExtension());
        this.on('extension-results-changed', event => {
            this.showResultCount(event.detail);
        });
        this.on('extension-opened', () => this.showDetailsPane(true));
        this.on('extension-action', event => this.perform(event.detail));
        this.on('extension-reveal', event => this.revealExtension(event.detail.id));
        this.on('registry-offline', () => this.showOfflineMessage());
        this.handleEvents('click', {
            refresh: () => this.load(true),
            'install-package': () => executeAction('install-package'),
            'review-updates': () => this.reviewUpdates(),
            back: () => this.showDetailsPane(false)
        });
        void this.load();
    }

    get browser() {
        return this.querySelector('.extension-browser');
    }

    showDetailsPane(visible) {
        this.browser.toggleAttribute('data-showing-details', visible);
    }

    get searchControl() {
        return this.querySelector('.extension-search');
    }

    get stateControl() {
        return this.querySelector('.extension-state');
    }

    get sourceControl() {
        return this.querySelector('.extension-source');
    }

    get refreshControl() {
        return this.querySelector('[data-click-action="refresh"]');
    }

    get updateAllControl() {
        return this.querySelector('[data-click-action="review-updates"]');
    }

    get resultsControl() {
        return this.querySelector('cm-extension-results');
    }

    get detailsControl() {
        return this.querySelector('cm-extension-details');
    }

    get selected() {
        return this.resultsControl.selected;
    }

    get filters() {
        return {
            query: this.searchControl.value,
            state: this.stateControl.value,
            source: this.sourceControl.value
        };
    }

    get statusLabel() {
        return this.querySelector('.extension-status');
    }

    showStatus(value) {
        this.statusLabel.textContent = value;
    }

    showOfflineMessage() {
        this.showStatus(L`Offline · showing cached registry information`);
    }

    get loadStatus() {
        if (this.warnings.length) return L`Some extension manifests could not be read.`;
        return '';
    }

    showLoadStatus() {
        if (registryService.offline) return this.showOfflineMessage();
        this.showStatus(this.loadStatus);
    }

    async reportError(title, error) {
        this.showStatus('');
        await dialog.alert(error.message, { title });
    }

    async load(refresh = false) {
        this.loading = true;
        this.showStatus(L`Loading extensions…`);
        try {
            await this.loadInstalled();
            await this.loadCatalog(refresh);
            this.showLoadStatus();
        } catch (error) {
            await this.reportError(L`Extensions could not be loaded`, error);
        } finally {
            this.loading = false;
        }
    }

    async loadInstalled() {
        const local = await installedExtensions();
        this.installed = local.extensions;
        this.warnings = local.warnings;
        this.updateRows();
    }

    async loadCatalog(refresh) {
        try {
            this.catalog = await registryService.catalog({ refresh });
            this.resultsControl.catalogUnavailable = false;
        } catch {
            this.resultsControl.catalogUnavailable = true;
        }
        this.updateRows();
    }

    async refreshInstalled() {
        try {
            await this.loadInstalled();
        } catch (error) {
            await this.reportError(L`Installed extensions could not be read`, error);
        }
    }

    updateRows() {
        if (!this.isConnected) return;
        this.rows = mergeExtensions(this.catalog, this.installed);
        this.detailsControl.rows = this.rows;
        this.resultsControl.show(this.rows, this.filters);
        this.showUpdateCount();
        this.trackUpdates();
    }

    trackUpdates() {
        if (!this.catalog.length) return;
        trackAvailableUpdates(this.installed, this.catalog);
    }

    showUpdateCount() {
        const count = this.rows.filter(isOutOfDate).length;
        this.updateAllControl.disabled = !count;
        this.updateAllControl.querySelector('.button-label').textContent = count
            ? L`Update all (${count})`
            : L`Update all`;
    }

    async reviewUpdates() {
        this.showStatus(L`Checking for updates…`);
        await executeAction('review-extension-updates');
        this.showLoadStatus();
    }

    filterResults() {
        this.resultsControl.filter(this.filters);
    }

    showRowInResults(row) {
        if (this.resultsControl.visibleRows.includes(row)) return;
        this.searchControl.value = '';
        this.stateControl.value = 'all';
        this.sourceControl.value = row.remote ? 'remote' : 'installed';
        this.filterResults();
    }

    revealExtension(id) {
        const row = this.rows.find(entry => entry.id === id);
        if (!row) return;
        this.showRowInResults(row);
        this.resultsControl.selectExtension(id);
    }

    get countLabel() {
        return this.querySelector('.extension-count');
    }

    showResultCount({ count, total }) {
        this.countLabel.textContent = count === total
            ? extensionCount(total)
            : L`Showing ${count} / ${total} extensions`;
    }

    showSelectedExtension() {
        if (this.detailsControl.extension === this.selected) return;
        void this.detailsControl.show(this.selected);
    }

    getAction({ action, version }) {
        return createExtensionAction(action, {
            row: this.selected,
            version,
            releases: this.detailsControl.versions,
            installed: this.installed,
            catalog: this.catalog,
            onProgress: id => this.showStatus(L`Installing ${id}…`),
            onStatus: message => this.showStatus(message)
        });
    }

    async perform(request) {
        if (!this.selected) return;
        const action = this.getAction(request);
        if (!action) return;
        try {
            if (await action.execute()) this.showStatus(action.completionMessage);
        } catch (error) {
            await this.reportError(L`Extension change failed`, error);
        } finally {
            await this.refreshInstalled();
        }
    }

    render() {
        this.innerHTML = `<div class="search-and-filters">
            <div class="extension-toolbar">
                <sl-select class="extension-source" label="${L`Source`}" value="remote">
                    <sl-option value="remote">${L`Remote`}</sl-option>
                    <sl-option value="installed">${L`Installed`}</sl-option>
                </sl-select>
                <sl-input class="extension-search" clearable
                    label="${L`Search extensions`}"
                    placeholder="${L`Search ID, name, or author`}">
                </sl-input>
                <sl-select class="extension-state" label="${L`Show`}" value="all">
                    <sl-option value="all">${L`All`}</sl-option>
                    <sl-option value="out-of-date">${L`Out of date`}</sl-option>
                    <sl-option value="not-installed">${L`Not installed`}</sl-option>
                </sl-select>
                <sl-button data-click-action="refresh" title="${L`Refresh`}">
                    <sl-icon slot="prefix" name="arrow-clockwise"></sl-icon>
                    <span class="button-label">${L`Refresh`}</span>
                </sl-button>
                <sl-button data-click-action="install-package"
                    title="${L`Install from file`}">
                    <sl-icon slot="prefix" name="box-arrow-up"></sl-icon>
                    <span class="button-label">${L`Install from file`}</span>
                </sl-button>
                <sl-button data-click-action="review-updates" disabled
                    title="${L`Update all`}">
                    <sl-icon slot="prefix" name="download"></sl-icon>
                    <span class="button-label">${L`Update all`}</span>
                </sl-button>
            </div>
        </div>
        <div class="extension-browser">
            <section class="extension-results-pane">
                <cm-extension-results role="region"
                    aria-label="${L`Extension results`}">
                </cm-extension-results>
                <footer class="status-bar">
                    <span class="extension-count" aria-live="polite"></span>
                    <span class="extension-status" role="status"></span>
                </footer>
            </section>
            <section class="extension-detail-pane">
                <sl-button class="extension-back" variant="text" size="small"
                    data-click-action="back">
                    <sl-icon slot="prefix" name="arrow-left"></sl-icon>
                    ${L`Back`}
                </sl-button>
                <cm-extension-details aria-label="${L`Extension details`}">
                </cm-extension-details>
            </section>
        </div>`;
    }
}

registerSettings(ExtensionSettings);
