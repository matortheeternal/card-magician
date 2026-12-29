import ReactiveComponent from '../ReactiveComponent.js';
import platform from '../../../shared/platformAdapter.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import { createCardsFromArt } from '../../../domain/artLibrary/createCardsFromArt.js';
import { executeAction } from '../../systems/actionSystem.js';
import { openModal } from '../../modals/modalManager.js';
import { runArtOperation } from './runArtOperation.js';
import { reportMoveSkips } from './reportMoveSkips.js';
import MoveOperation from '../../../domain/artLibrary/operations/MoveOperation.js';
import { imageCountLabel } from '../artBrowser/imageCountLabel.js';
import {
    loadCreditRules
} from '../../../domain/artLibrary/credits/creditRulePreferences.js';
import { reverseSearchImage } from '../../../domain/artLibrary/reverseImageSearch.js';
import { rootMenu, selectionMenu } from './artMenus.js';
import '../contextMenu/contextMenu.js';
import '../artSidebar/ArtSidebar.js';
import '../artBrowser/ArtBrowser.js';
import '../artDetails/ArtDetails.js';

const L = localize('art-library-view');

export default class ArtLibraryView extends ReactiveComponent {
    selection = [];
    usage = new Map();

    get sidebar() { return this.querySelector('cm-art-sidebar'); }
    get browser() { return this.querySelector('cm-art-browser'); }
    get details() { return this.querySelector('cm-art-details'); }
    get contextMenu() { return this.querySelector('cm-context-menu'); }
    get workspaceTabs() { return document.querySelector('#workspace-tabs'); }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = `
            <cm-art-sidebar></cm-art-sidebar>
            <cm-art-browser></cm-art-browser>
            <cm-art-details></cm-art-details>
            <cm-context-menu></cm-context-menu>`;
    }

    bind() {
        this.bindLibraryEvents();
        this.bindSelectionEvents();
    }

    bindLibraryEvents() {
        this.on('cm-art-browser-refresh', ({ detail }) => this.refresh(detail));
        this.on('cm-art-query', ({ detail }) => this.applyQuery(detail));
        this.on('cm-art-add-root', () => this.browser.addRoot());
        this.on('cm-art-rescan', () => artLibrary.scanAll());
        this.on('cm-art-toggle-primary', ({ detail }) => {
            this.togglePrimary(this.findRoot(detail.rootId));
        });
        this.on('cm-art-root-menu', ({ detail }) => {
            const menu = rootMenu(this, this.findRoot(detail.rootId));
            void this.contextMenu.open(menu, detail.x, detail.y);
        });
    }

    bindSelectionEvents() {
        this.on('cm-art-selection-change', ({ detail }) => this.select(detail.assets));
        this.on('cm-art-open', ({ detail }) => this.openFile(detail.asset.filePath()));
        this.on('cm-art-show-folder', ({ detail }) => this.showFolder(detail.asset));
        this.on('cm-art-open-source', ({ detail }) => this.openSource(detail.asset));
        this.on('cm-art-reverse-search', ({ detail }) => {
            void this.reverseSearch(detail.asset);
        });
        this.on('cm-art-context-menu', ({ detail }) => {
            const menu = selectionMenu(this, this.selection);
            void this.contextMenu.open(menu, detail.x, detail.y);
        });
        this.on('cm-art-tag-add', ({ detail }) => {
            artLibrary.addTag(this.selection, detail.tag);
        });
        this.on('cm-art-tag-remove', ({ detail }) => {
            artLibrary.removeTag(this.selection, detail.tag);
        });
        this.on('cm-art-metadata-change', ({ detail }) => {
            artLibrary.setMetadata(this.selection, detail.field, detail.value);
        });
        this.on('cm-art-create-cards', () => this.createCards());
        this.on('cm-art-hide', () => this.hideSelection());
        this.on('cm-art-trash', () => this.trashSelection());
        this.on('cm-art-move', ({ detail }) => {
            void this.moveAssets(detail.assets, this.findRoot(detail.rootId));
        });
    }

    applyQuery({ query, combine }) {
        if (combine && query) {
            this.browser.toggleQueryTerm(query);
            return;
        }
        this.browser.setQuery(query);
    }

    activate() {
        this.browser.activate();
    }

    refresh({ selection, usage }) {
        this.usage = usage;
        this.sidebar.update(artLibrary, activeProject, usage);
        this.select(selection);
    }

    select(assets) {
        this.selection = assets;
        this.details.show(assets, this.usage);
    }

    findRoot(rootId) {
        return artLibrary.roots.find(root => root.id === rootId);
    }

    togglePrimary(root) {
        artLibrary.togglePrimaryRoot(activeProject, root);
    }

    async removeRoot(root) {
        const message = [
            L`Remove ${root.name} from the art library?`,
            L`Its images stay on disk, but their tags and credits are forgotten.`
        ].join(' ');
        const confirmed = await dialog.confirm(message, {
            title: L`Remove folder`, confirmLabel: L`Remove`
        });
        if (!confirmed) return;
        await artLibrary.removeRoot(root);
    }

    openRoot(root) {
        return this.openFile(root.path);
    }

    async showFolder(asset) {
        await this.openFile(asset.root.filePath(asset.folder));
    }

    async openFile(pathPromise) {
        try {
            await platform.sysopen(await pathPromise);
        } catch (error) {
            toast.warning(L`Could not open: ${error.message}`);
        }
    }

    async openSource(asset) {
        try {
            await platform.openUrl(asset.sourceUrl);
        } catch (error) {
            toast.warning(L`Could not open the source page: ${error.message}`);
        }
    }

    async reverseSearch(asset) {
        try {
            await reverseSearchImage(asset);
        } catch (error) {
            toast.warning(L`Could not start the image search: ${error.message}`);
        }
    }

    async createCards() {
        const { cards, failed } = await createCardsFromArt(activeGame, this.selection);
        if (failed)
            toast.warning(L`${imageCountLabel(failed)} could not be made into cards.`);
        if (!cards.length) return;
        await executeAction('create-cards', cards);
        this.workspaceTabs.value = 'cards';
        await executeAction('reveal-card', cards[0]);
    }

    async findCredits(assets) {
        openModal('cm-find-credits-modal', { assets, rules: await loadCreditRules() });
    }

    convertSelection() {
        openModal('cm-convert-art-modal', {
            assets: this.selection,
            onConfirm: ({ operation }) => this.convert(operation)
        });
    }

    editPolicy(root) {
        openModal('cm-convert-art-modal', {
            root,
            profile: root.policy,
            onConfirm: ({ profile, operation }) => {
                artLibrary.setPolicy(root, profile);
                if (operation) void this.convert(operation);
            }
        });
    }

    async convert(operation) {
        const { skipped } = await runArtOperation(operation, {
            title: L`Converting images`,
            doneMessage: count => L`Converted ${imageCountLabel(count)}.`
        });
        const kept = skipped.filter(({ reason }) => reason === 'notSmaller').length;
        if (!kept) return;
        toast.info(L`Kept ${imageCountLabel(kept)} that would not have been smaller.`);
    }

    organizeRoot(root) {
        openModal('cm-organize-art-modal', {
            root,
            assets: artLibrary.assetsOf(root),
            pattern: root.organizePattern,
            onConfirm: ({ pattern, operation }) => {
                artLibrary.setOrganizePattern(root, pattern);
                return runArtOperation(operation, {
                    title: L`Organizing images`,
                    doneMessage: count => L`Moved ${imageCountLabel(count)}.`
                });
            }
        });
    }

    async moveAssets(assets, root) {
        const operation = new MoveOperation(artLibrary, root).plan(assets);
        const { skipped } = await runArtOperation(operation, {
            title: L`Moving images`,
            doneMessage: count => L`Moved ${imageCountLabel(count)} to ${root.name}.`
        });
        this.browser.refresh();
        reportMoveSkips(skipped);
    }

    hideSelection() {
        const count = this.selection.length;
        artLibrary.ignore(this.selection);
        toast.info(L`Hid ${imageCountLabel(count)}. Hidden images stay on disk.`);
    }

    hideFolder() {
        const [asset] = this.selection;
        artLibrary.ignoreFolder(asset.root, asset.folder);
        toast.info(L`Hid the folder ${asset.folder}.`);
    }

    async trashSelection() {
        const assets = this.selection;
        const confirmed = await dialog.confirm(
            L`Move ${imageCountLabel(assets.length)} to the trash?`,
            { title: L`Move to trash`, confirmLabel: L`Move to trash` }
        );
        if (!confirmed) return;
        const { trashed, failed } = await artLibrary.trash(assets);
        if (failed)
            toast.warning(L`${imageCountLabel(failed)} could not be moved to the trash.`);
        if (trashed.length)
            toast.success(L`Moved ${imageCountLabel(trashed.length)} to the trash.`);
    }
}

customElements.define('cm-art-library-view', ArtLibraryView);
