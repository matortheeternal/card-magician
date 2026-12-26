import ReactiveComponent from '../ReactiveComponent.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { normalizeVersion } from '../../../domain/extensions/extensionMetadata.js';
import { renderTime } from '../extensionDetails/renderTime.js';

const L = localize('extensions');

const stateBadges = {
    revoked: { variant: 'danger', label: () => L`Revoked` },
    deprecated: { variant: 'warning', label: () => L`Deprecated` }
};

export default class ExtensionVersions extends ReactiveComponent {
    #versions = [];
    installedVersion = null;

    get versions() {
        return this.#versions;
    }

    set versions(versions) {
        this.#versions = versions;
        if (this.isConnected) this.render();
    }

    connectedCallback() {
        this.handleEvents('click', {
            'download-version': event => this.download(event)
        });
        this.render();
    }

    download(event) {
        const { version } = event.target.closest('[data-version]').dataset;
        this.emit('extension-action', { action: 'download', version });
    }

    renderBadges(release) {
        const badges = [];
        if (normalizeVersion(this.installedVersion) === release.version)
            badges.push(`<ltc-badge color="neutral">${L`Installed`}</ltc-badge>`);
        const state = stateBadges[release.state];
        if (state) badges.push(this.renderStateBadge(state));
        return badges.join(' ');
    }

    renderStateBadge({ variant, label }) {
        return `<ltc-badge color="${variant}">${label()}</ltc-badge>`;
    }

    renderDownload(release) {
        if (release.state !== 'published') return '';
        return (
            `<ltc-button variant="icon"
                aria-label="${L`Download ${release.version}`}"
                data-click-action="download-version"
                data-version="${esc(release.version)}">
                <ltc-icon name="download"></ltc-icon>
            </ltc-button>`
        );
    }

    renderNotes(release) {
        if (!release.notes) return '';
        return `<p>${escapeHTML(release.notes)}</p>`;
    }

    renderRelease(release) {
        const published = Number.isFinite(release.published)
            ? renderTime(release.published)
            : '';
        return (
            `<tr>
                <td><strong>${escapeHTML(release.version)}</strong></td>
                <td>${published}</td>
                <td>${this.renderBadges(release)}${this.renderNotes(release)}</td>
                <td>${this.renderDownload(release)}</td>
            </tr>`
        );
    }

    render() {
        if (!this.#versions.length) {
            this.innerHTML = `<p class="text-muted">${L`No published releases.`}</p>`;
            return;
        }
        this.innerHTML = (
            `<table>
                <thead><tr>
                    <th>${L`Version`}</th><th>${L`Published`}</th><th></th><th></th>
                </tr></thead>
                <tbody>
                    ${this.#versions.map(release => this.renderRelease(release)).join('')}
                </tbody>
            </table>`
        );
    }
}

customElements.define('cm-extension-versions', ExtensionVersions);
