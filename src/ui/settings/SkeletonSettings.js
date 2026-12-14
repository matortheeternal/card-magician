import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import { openModal } from '../modals/modalManager.js';
import platform from '../../shared/platformAdapter.js';
import { escapeHTML } from '../../shared/htmlUtils.js';
import SetSkeleton, {
    SKELETON_EXTENSION
} from '../../domain/projects/skeleton/SetSkeleton.js';
import {
    deleteLibrarySkeleton,
    listLibrarySkeletons,
    saveLibrarySkeleton
} from '../../domain/projects/skeleton/skeletonLibrary.js';
import renderSkeletonSettingsHtml from './skeletonSettings.html.js';

const L = localize('settings');
const report = createReporter({ unit: 'SkeletonSettings', label: 'Skeleton Settings' });
const SKELETON_FILTERS = [{ name: 'Card Magician Skeleton', extensions: ['cmsk'] }];

function formatOption(value, label) {
    const escapedValue = escapeHTML(String(value));
    return `<sl-option value="${escapedValue}">${escapeHTML(label)}</sl-option>`;
}

export default class SkeletonSettings extends CardMagicianSettings {
    static id = 'cm-skeleton-settings';
    static parentId = 'cm-project-settings';
    static label = L`Skeleton`;
    static groupWeight = 175;

    #library = [];

    static search() {
        return [];
    }

    actionButton(action) {
        return this.querySelector(`[data-click-action="${action}"]`);
    }

    get summaryEl() { return this.querySelector('.skeleton-summary'); }
    get librarySelect() { return this.querySelector('.library-select'); }
    get exportButton() { return this.actionButton('exportSkeleton'); }
    get saveLibraryButton() { return this.actionButton('saveToLibrary'); }
    get clearButton() { return this.actionButton('clearSkeleton'); }
    get applyLibraryButton() { return this.actionButton('applyLibrary'); }
    get deleteLibraryButton() { return this.actionButton('deleteLibrary'); }

    bind() {
        this.handleEvents('click', {
            importSkeleton: () => this.importSkeleton(),
            exportSkeleton: () => this.exportSkeleton(),
            saveToLibrary: () => this.saveToLibrary(),
            clearSkeleton: () => this.clearSkeleton(),
            applyLibrary: () => this.applyLibrary(),
            deleteLibrary: () => this.deleteLibrary(),
            openCanonSetModal: () => this.openCanonSetModal()
        });
        this.addEventListener('sl-change', () => this.updateButtons());
        this.watch('skeleton', activeProject, 'skeleton', () => {
            this.updateCurrentSummary();
        });
        void this.loadLibrary();
    }

    render() {
        const hasGenerator = Boolean(activeGame.skeletonGenerator);
        this.innerHTML = renderSkeletonSettingsHtml(hasGenerator);
        this.updateCurrentSummary();
    }

    updateCurrentSummary() {
        const skeleton = activeProject?.skeleton;
        if (!skeleton) {
            this.summaryEl.textContent = L`No set skeleton is configured.`;
            this.updateButtons();
            return;
        }
        const name = skeleton.name || L`Untitled skeleton`;
        const count = skeleton.slots.length;
        this.summaryEl.innerHTML = (
            `<strong>${escapeHTML(name)}</strong> — ${L`${count} slots`}`
        );
        this.updateButtons();
    }

    updateButtons() {
        const hasSkeleton = Boolean(activeProject?.skeleton);
        this.exportButton.disabled = !hasSkeleton;
        this.saveLibraryButton.disabled = !hasSkeleton;
        this.clearButton.disabled = !hasSkeleton;
        const hasLibrarySelection = Boolean(this.librarySelect?.value);
        this.applyLibraryButton.disabled = !hasLibrarySelection;
        this.deleteLibraryButton.disabled = !hasLibrarySelection;
    }

    async loadLibrary() {
        this.#library = await listLibrarySkeletons(activeGame.id);
        this.librarySelect.innerHTML = this.#library
            .map((entry, index) => formatOption(index, `${entry.name} (${entry.count})`))
            .join('');
        this.librarySelect.value = '';
        this.updateButtons();
    }

    openCanonSetModal() {
        openModal('cm-canon-set-skeleton-modal', {
            onGenerate: (setInfo, applyToProject) => {
                return this.generateSkeleton(setInfo, applyToProject);
            }
        });
    }

    async importSkeleton() {
        try {
            const filePath = await platform.openSingleFileDialog(
                L`Import set skeleton`, SKELETON_FILTERS
            );
            if (!filePath) return;
            const skeleton = await SetSkeleton.load(filePath, activeGame.Card);
            await activeProject.setSkeleton(skeleton);
            toast.success(L`Imported skeleton "${skeleton.name || filePath}".`);
        } catch (error) {
            report('importSkeleton', error);
            await dialog.alert(L`Failed to import skeleton: ${error.message}`);
        }
    }

    async exportSkeleton() {
        if (!activeProject.skeleton) return;
        try {
            const stem = activeProject.skeleton.name || 'skeleton';
            const filePath = await platform.saveSingleFileDialog(
                L`Export set skeleton`, `${stem}${SKELETON_EXTENSION}`, SKELETON_FILTERS
            );
            if (!filePath) return;
            await activeProject.skeleton.save(filePath);
            toast.success(L`Exported skeleton.`);
        } catch (error) {
            report('exportSkeleton', error);
            await dialog.alert(L`Failed to export skeleton: ${error.message}`);
        }
    }

    async saveToLibrary() {
        if (!activeProject.skeleton) return;
        const name = await dialog.prompt(
            L`Enter a name for this skeleton in your library:`,
            activeProject.skeleton.name || activeProject.name || 'Set Skeleton'
        );
        if (!name?.trim()) return;
        try {
            activeProject.skeleton.name = name.trim();
            await activeProject.saveSkeleton();
            await saveLibrarySkeleton(activeGame.id, activeProject.skeleton, name.trim());
            await this.loadLibrary();
            this.updateCurrentSummary();
            toast.success(L`Saved "${name.trim()}" to skeleton library.`);
        } catch (error) {
            report('saveToLibrary', error);
            await dialog.alert(L`Failed to save skeleton: ${error.message}`);
        }
    }

    async clearSkeleton() {
        if (!activeProject.skeleton) return;
        const confirmed = await dialog.confirm(
            L`Remove the set skeleton from this project?`
            + ` ${L`Existing cards will not be affected.`}`
        );
        if (!confirmed) return;
        await activeProject.setSkeleton(null);
        toast.info(L`Cleared project skeleton.`);
    }

    async applyLibrary() {
        const entry = this.#library[Number(this.librarySelect.value)];
        if (!entry) return;
        try {
            const skeleton = await SetSkeleton.load(entry.filePath, activeGame.Card);
            await activeProject.setSkeleton(skeleton);
            toast.success(L`Applied skeleton "${entry.name}".`);
        } catch (error) {
            report('applyLibrary', error, [entry.filePath]);
            await dialog.alert(L`Failed to apply skeleton: ${error.message}`);
        }
    }

    async deleteLibrary() {
        const entry = this.#library[Number(this.librarySelect.value)];
        if (!entry) return;
        const confirmed = await dialog.confirm(
            L`Delete "${entry.name}" from the skeleton library?`
        );
        if (!confirmed) return;
        await deleteLibrarySkeleton(entry.filePath);
        await this.loadLibrary();
        toast.info(L`Deleted "${entry.name}" from skeleton library.`);
    }

    async generateSkeleton(setInfo, applyToProject) {
        try {
            const data = await activeGame.skeletonGenerator.generate(setInfo);
            const skeleton = SetSkeleton.fromData(data, activeGame.Card);
            const baseName = `${setInfo.code}-${setInfo.name}`;
            await saveLibrarySkeleton(activeGame.id, skeleton, baseName);
            await this.loadLibrary();
            if (applyToProject) await activeProject.setSkeleton(skeleton);
            toast.success(
                applyToProject
                    ? L`Generated and applied skeleton from ${setInfo.name}.`
                    : L`Saved skeleton from ${setInfo.name} to library.`
            );
        } catch (error) {
            report('generateSkeleton', error, [setInfo.code]);
            await dialog.alert(L`Failed to generate skeleton: ${error.message}`);
            throw error;
        }
    }
}

registerSettings(SkeletonSettings);
