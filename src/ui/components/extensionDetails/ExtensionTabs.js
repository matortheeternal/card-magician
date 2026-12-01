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
        return `<sl-tab slot="nav" panel="${name}" ${active}>${label}</sl-tab>`;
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
        this.innerHTML = (
            `<sl-tab-group>
                ${this.renderTabNav()}
                <sl-tab-panel name="overview">${this.model.overview}</sl-tab-panel>
                <sl-tab-panel name="dependencies">
                    <cm-extension-dependencies></cm-extension-dependencies>
                </sl-tab-panel>
                <sl-tab-panel name="dependents">
                    <cm-extension-dependents></cm-extension-dependents>
                </sl-tab-panel>
                <sl-tab-panel name="versions">
                    <cm-extension-versions></cm-extension-versions>
                </sl-tab-panel>
            </sl-tab-group>`
        );
        this.fillPanels();
    }
}

customElements.define('cm-extension-tabs', ExtensionTabs);
