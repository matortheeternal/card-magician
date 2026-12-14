import ReactiveMenu from './ReactiveMenu.js';
import platform from '../../shared/platformAdapter.js';
import { onActiveProjectChanged } from '../../domain/projects/projectManager.js';
import { executeAction } from '../systems/actionSystem.js';
import { openModal } from '../modals/modalManager.js';

const L = localize('version-control');
const VC_SETTINGS_KEY = 'versionControlSettings';

function emptyStatus() {
    return {
        isRepo: false,
        changes: [],
        conflicts: [],
        ahead: 0,
        behind: 0,
        summary: ''
    };
}

async function loadVcSettings() {
    return (await platform.getStoredData(VC_SETTINGS_KEY)) || {};
}

async function getAuthor() {
    const settings = await loadVcSettings();
    if (!settings.authorName && !settings.authorEmail) return null;
    return { name: settings.authorName || '', email: settings.authorEmail || '' };
}

export default class VersionControlMenu extends ReactiveMenu {
    id = 'version-control';
    title = L`Version Control`;
    gitInfo = { available: true, installUrl: 'https://git-scm.com/downloads' };
    status = emptyStatus();

    constructor() {
        super();
        if (!platform.canUseVersionControl) return;
        this.subscribe();
        void this.refresh();
    }

    subscribe() {
        onActiveProjectChanged(() => {
            void this.refresh();
        });
    }

    async refresh() {
        if (!platform.canUseVersionControl) return;
        this.gitInfo = await platform.gitCheckAvailable();
        const folderPath = window.activeProject?.folderPath;
        if (!this.gitInfo.available || !folderPath) {
            this.status = emptyStatus();
            changed(this);
            return;
        }
        this.status = await platform.gitStatus(folderPath);
        changed(this);
    }

    get badge() {
        if (!this.gitInfo.available || !this.status.isRepo) return null;
        if (this.status.conflicts.length)
            return { text: '!', variant: 'danger' };
        if (this.status.changes.length)
            return { text: this.status.changes.length, variant: 'primary' };
        if (this.status.behind > 0)
            return { text: '↓', variant: 'warning' };
        return null;
    }

    async enableVersionControl() {
        const folderPath = window.activeProject?.folderPath;
        if (!folderPath) {
            await dialog.alert(L`Save the project before enabling version control.`);
            return;
        }
        try {
            const settings = await loadVcSettings();
            const author = await getAuthor();
            await platform.gitInit(folderPath, {
                ignoreDist: settings.ignoreDistByDefault !== false,
                author
            });
            toast.success(L`Version control enabled for this project.`);
            await this.refresh();
        } catch (error) {
            await dialog.alert(error.message);
        }
    }

    async saveCheckpoint() {
        const folderPath = window.activeProject?.folderPath;
        if (!folderPath) return;
        await this.refresh();
        if (!this.status.changes.length) {
            toast.info(L`No changes to save.`);
            return;
        }
        const message = await dialog.prompt(L`Checkpoint summary`, {
            defaultValue: this.status.summary
        });
        if (message === null) return;
        try {
            const author = await getAuthor();
            await platform.gitCommit(folderPath, { message, author });
            toast.success(L`Checkpoint saved.`);
            await this.refresh();
        } catch (error) {
            await dialog.alert(error.message);
        }
    }

    async resolveConflicts(folderPath, conflicts) {
        for (const conflict of conflicts) {
            const choice = await dialog.choice(
                L`Conflict in ${conflict.label}. Which version should be kept?`,
                [
                    { id: 'ours', label: L`Keep My Version` },
                    { id: 'theirs', label: L`Use Remote Version` }
                ]
            );
            if (!choice) return false;
            await platform.gitResolveConflict(folderPath, conflict.filePath, choice);
        }
        const author = await getAuthor();
        await platform.gitCommit(folderPath, {
            message: 'Resolve merge conflicts',
            author
        });
        return true;
    }

    async finishConflicts(folderPath, conflicts, author) {
        if (!conflicts?.length) return;
        const resolved = await this.resolveConflicts(folderPath, conflicts);
        if (resolved) await platform.gitSync(folderPath, { author });
    }

    async syncProject() {
        const folderPath = window.activeProject?.folderPath;
        if (!folderPath) return;
        try {
            const author = await getAuthor();
            const result = await platform.gitSync(folderPath, { author });
            await this.finishConflicts(folderPath, result.conflicts, author);
            toast.success(L`Project synced with remote repository.`);
            await this.refresh();
        } catch (error) {
            await dialog.alert(error.message);
        }
    }

    async openHistory() {
        const folderPath = window.activeProject?.folderPath;
        if (!folderPath) return;
        openModal('cm-vc-history-modal', {
            folderPath,
            onRestored: () => this.refresh()
        });
    }

    async openInTerminal() {
        const folderPath = window.activeProject?.folderPath;
        if (!folderPath) {
            await dialog.alert(L`Save the project before opening its folder.`);
            return;
        }
        try {
            const settings = await loadVcSettings();
            await platform.openTerminal(folderPath, settings.terminalPath || '');
        } catch (error) {
            await dialog.alert(error.message);
        }
    }

    get repoItems() {
        if (!this.gitInfo.available) {
            return [this.menuItem(
                L`Install Git...`,
                () => platform.openUrl(this.gitInfo.installUrl)
            )];
        }
        if (!this.status.isRepo) {
            return [this.menuItem(
                L`Enable Version Control`,
                () => this.enableVersionControl()
            )];
        }
        const count = this.status.changes.length;
        const checkpointLabel = count
            ? L`Save Checkpoint (${count})`
            : L`Save Checkpoint`;
        return [
            this.menuItem(checkpointLabel, () => this.saveCheckpoint()),
            this.menuItem(L`Sync`, () => this.syncProject()),
            this.menuItem(L`History...`, () => this.openHistory()),
            this.menuItem(L`Refresh Status`, () => this.refresh())
        ];
    }

    get items() {
        return [
            ...this.repoItems,
            this.DIVIDER,
            this.menuItem(L`Open Project in Terminal`, () => this.openInTerminal()),
            this.menuItem(
                L`Version Control Settings`,
                () => executeAction('open-settings', 'cm-version-control-settings')
            )
        ];
    }
}
