import ExtensionRelationList from './ExtensionRelationList.js';

const L = localize('extensions');

export default class ExtensionDependents extends ExtensionRelationList {
    get emptyText() {
        return L`No other extension depends on this one.`;
    }

    renderStatus(item) {
        if (!item.row.installed) return '';
        return `<ltc-badge color="neutral">${L`Installed`}</ltc-badge>`;
    }
}

customElements.define('cm-extension-dependents', ExtensionDependents);
