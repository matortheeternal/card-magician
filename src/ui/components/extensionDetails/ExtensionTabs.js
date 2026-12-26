import ReactiveComponent from '../ReactiveComponent.js';
import '../extensionRelations/ExtensionDependencies.js';
import '../extensionRelations/ExtensionDependents.js';
import '../extensionRelations/ExtensionVersions.js';

const L = localize('extensions');

export default class ExtensionTabs extends ReactiveComponent {
    model = {
        activeTab: 'overview',
        overview: '',
        dependencies: [],
        dependents: [],
        versions: [],
        installedVersion: null
    };

    get dependenciesPanel() {
        return this.querySelector('cm-extension-dependencies');
    }

    get dependentsPanel() {
        return this.querySelector('cm-extension-dependents');
    }

    get versionsPanel() {
        return this.querySelector('cm-extension-versions');
    }

    show(model) {
        Object.assign(this.model, model);
        this.render();
    }

    fillPanels() {
        this.dependenciesPanel.items = this.model.dependencies;
        this.dependentsPanel.items = this.model.dependents;
        this.versionsPanel.installedVersion = this.model.installedVersion;
        this.versionsPanel.versions = this.model.versions;
    }

    renderTab(name, label) {
        const active = name === this.model.activeTab ? 'active' : '';
        return `<ltc-tab value="${name}" ${active}>${label}</ltc-tab>`;
    }

    renderTabNav() {
        const { dependencies, dependents, versions } = this.model;
        return [
            this.renderTab('overview', L`Overview`),
            this.renderTab('dependencies', L`Dependencies (${dependencies.length})`),
            this.renderTab('dependents', L`Dependents (${dependents.length})`),
            this.renderTab('versions', L`Versions (${versions.length})`)
        ].join('\n');
    }

    render() {
        this.setAttribute('ltc-scope', '');
        const active = name => name === this.model.activeTab ? 'active' : '';
        this.innerHTML = (
            `<ltc-tabs publish="extension-details">
                ${this.renderTabNav()}
            </ltc-tabs>
            <ltc-router subscribe="extension-details">
                <ltc-view value="overview" ${active('overview')}>
                    ${this.model.overview}
                </ltc-view>
                <ltc-view value="dependencies" ${active('dependencies')}>
                    <cm-extension-dependencies></cm-extension-dependencies>
                </ltc-view>
                <ltc-view value="dependents" ${active('dependents')}>
                    <cm-extension-dependents></cm-extension-dependents>
                </ltc-view>
                <ltc-view value="versions" ${active('versions')}>
                    <cm-extension-versions></cm-extension-versions>
                </ltc-view>
            </ltc-router>`
        );
        this.fillPanels();
    }
}

customElements.define('cm-extension-tabs', ExtensionTabs);
