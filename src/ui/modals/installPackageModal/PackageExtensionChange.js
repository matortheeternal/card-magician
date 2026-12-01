import ExtensionChange from '../../components/extensionChangeList/ExtensionChange.js';
import { packageExtensionStatus } from './packageExtensionStatus.js';

const L = localize('install-package-modal');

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
        const status = packageExtensionStatus(this.extension);
        return [{ variant: status.variant, label: status.label() }];
    }

    get tooltipLines() {
        const lines = [
            this.extension.relativePath,
            L`Version ${this.extension.metadata.version}`
        ];
        if (!this.extension.isNew)
            lines.push(L`Installed version: ${this.extension.installedVersion}`);
        if (this.extension.requiredAppVersion)
            lines.push(L`Requires Card Magician ${this.extension.requiredAppVersion}`);
        return lines;
    }
}
