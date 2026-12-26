import { registerModal, openModal } from '../modalManager.js';
import { registerAction } from '../../systems/actionSystem.js';
import { runExport } from '../../../domain/export/exporterManager.js';
import platform from '../../../shared/platformAdapter.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('publishing');
const POLL_INTERVAL_MS = 5000;
const MAX_POLL_ATTEMPTS = 36;

function wait(ms) {
    return new Promise(resolve => { setTimeout(resolve, ms); });
}

async function pollHubRebuild(rebuildRepo) {
    if (!rebuildRepo?.owner || !rebuildRepo?.repo) return null;
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt += 1) {
        await wait(POLL_INTERVAL_MS);
        const run = await platform.getHubBuildStatus(rebuildRepo);
        if (run?.status === 'completed') return run;
    }
    return null;
}

function saveCreatedSiteMetadata(result) {
    if (!result.hostResult?.siteId || !activeProject.publishing?.assetHost) return;
    activeProject.publishing.assetHost.siteId = result.hostResult.siteId;
    activeProject.publishing.assetHost.siteUrl = result.hostResult.siteUrl;
    changed(activeProject, 'publishing');
}

export default class PublishModal extends Modal {
    static id = 'cm-publish-modal';
    title = L`Publish Project`;
    phase = 'uploading';
    statusText = L`Uploading exported files...`;
    result = null;
    errorMessage = '';
    inBackground = false;

    connectedCallback() {
        super.connectedCallback();
        void this.executePublish();
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            background: () => this.dismissToBackground(),
            openUrl: target => platform.openUrl(target.dataset.url),
            copyUrl: target => this.copyUrl(target.dataset.url)
        };
    }

    async copyUrl(url) {
        await navigator.clipboard.writeText(url);
        toast.info(L`URL copied to clipboard.`);
    }

    dismissToBackground() {
        this.inBackground = true;
        this.close();
        toast.info(L`Publishing continues in the background.`);
    }

    async waitForRebuild(rebuildRepo) {
        if (!rebuildRepo) return;
        this.phase = 'rebuilding';
        this.statusText = L`Waiting for site rebuild to finish...`;
        if (!this.inBackground) this.render();
        const run = await pollHubRebuild(rebuildRepo);
        if (run?.conclusion && run.conclusion !== 'success')
            throw new Error(L`Hub rebuild finished with status: ${run.conclusion}`);
    }

    finishSuccess() {
        this.phase = 'done';
        if (this.inBackground) {
            toast.success(L`Project published successfully.`);
            return;
        }
        this.render();
    }

    finishError(error) {
        this.phase = 'error';
        this.errorMessage = error.message;
        if (this.inBackground) {
            toast.error(L`Publish failed: ${error.message}`);
            return;
        }
        this.render();
    }

    async executePublish() {
        try {
            const result = await platform.publishProject({
                projectDir: activeProject.folderPath,
                project: {
                    title: activeProject.title,
                    setCode: activeProject.setCode
                },
                publishingConfig: activeProject.publishing
            });
            this.result = result;
            saveCreatedSiteMetadata(result);
            await this.waitForRebuild(result.hubResult?.rebuildRepo);
            this.finishSuccess();
        } catch (error) {
            this.finishError(error);
        }
    }

    collectUrls() {
        const links = [];
        const setUrl = this.result?.hubResult?.setUrl;
        const siteUrl = this.result?.hostResult?.siteUrl;
        if (setUrl) links.push({ label: L`Hub Set Page`, url: setUrl });
        if (siteUrl) {
            links.push({ label: L`Hosted Assets`, url: siteUrl });
            const code = activeProject.setCode || 'set';
            const dmUrl = `${siteUrl}/draftmancer/${code}.txt`;
            links.push({ label: L`Draftmancer File`, url: dmUrl });
        }
        return links;
    }

    renderUrlRow(item) {
        const urlAttr = esc(item.url);
        return `<div style="display:flex;justify-content:space-between;
            align-items:center;gap:0.75rem;padding:0.35rem 0">
            <div>
                <strong>${escapeHTML(item.label)}</strong>
                <div><small class="text-muted">${escapeHTML(item.url)}</small></div>
            </div>
            <div style="display:flex;gap:0.35rem">
                <ltc-button size="small" variant="outline"
                    data-click-action="copyUrl" data-url="${urlAttr}">
                    ${L`Copy`}
                </ltc-button>
                <ltc-button size="small" color="primary"
                    data-click-action="openUrl" data-url="${urlAttr}">
                    ${L`Open`}
                </ltc-button>
            </div>
        </div>`;
    }

    renderBody() {
        if (this.phase === 'error')
            return `<p>${escapeHTML(this.errorMessage)}</p>`;
        if (this.phase === 'done') {
            const rows = this.collectUrls().map(item => this.renderUrlRow(item)).join('');
            return `<p>${L`Publishing complete.`}</p>${rows}`;
        }
        return `<p>${escapeHTML(this.statusText)}</p>
            <ltc-progress-bar indeterminate></ltc-progress-bar>`;
    }

    renderActions() {
        if (this.phase === 'uploading' || this.phase === 'rebuilding') {
            return `<ltc-button variant="outline" data-click-action="background">
                ${L`Run in Background`}
            </ltc-button>`;
        }
        return `<ltc-button color="primary" data-click-action="close">
            ${L`Close`}
        </ltc-button>`;
    }
}

registerModal(PublishModal);

async function publishProjectAction() {
    if (!platform.canPublish) return;
    if (!activeProject.folderPath) {
        await dialog.alert(L`Project must be saved before publishing.`);
        return;
    }
    const exported = await runExport('all');
    if (!exported) return;
    openModal('cm-publish-modal');
}

registerAction('publish-project', publishProjectAction);
