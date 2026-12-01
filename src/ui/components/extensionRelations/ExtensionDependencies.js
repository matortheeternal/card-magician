import ExtensionRelationList from './ExtensionRelationList.js';

const L = localize('extensions');

const statusBadges = {
    installed: { variant: 'neutral', label: () => L`Installed` },
    'not-installed': { variant: 'warning', label: () => L`Not installed` },
    incompatible: { variant: 'danger', label: () => L`Incompatible version installed` },
    unavailable: { variant: 'danger', label: () => L`Unavailable` }
};

export default class ExtensionDependencies extends ExtensionRelationList {
    get emptyText() {
        return L`This extension has no dependencies.`;
    }

    renderStatus(item) {
        const { variant, label } = statusBadges[item.status];
        return `<sl-badge variant="${variant}">${label()}</sl-badge>`;
    }
}

customElements.define('cm-extension-dependencies', ExtensionDependencies);
