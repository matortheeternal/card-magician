import ExtensionChange from '../../components/extensionChangeList/ExtensionChange.js';

const L = localize('install-package-modal');

const statuses = [{
    matches: extension => extension.isNew,
    variant: 'success',
    label: () => L`New`
}, {
    matches: extension => extension.isOutdated,
    variant: 'danger',
    label: () => L`Outdated`
}, {
    matches: extension => !extension.canInstall,
    variant: 'primary',
    label: () => L`Installed`
}, {
    matches: () => true,
    variant: 'primary',
    label: () => L`Updated`
}];

export default class PackageExtensionChange extends ExtensionChange {
    constructor(extension) {
        super();
        this.extension = extension;
    }

    get name() {
        return this.extension.name;
    }

    get category() {
        return this.extension.constructor.category;
    }

    get selectable() {
        return this.extension.canInstall;
    }

    get badges() {
        const status = statuses.find(entry => entry.matches(this.extension));
        return [{ variant: status.variant, label: status.label() }];
    }

    get tooltipLines() {
        const lines = [
            this.extension.relativePath,
            L`Version ${this.extension.metadata.version}`
        ];
        if (!this.extension.isNew)
            lines.push(L`Installed version: ${this.extension.installedVersion}`);
        return lines;
    }
}
