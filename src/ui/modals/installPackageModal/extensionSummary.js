import { countStatuses } from './packageExtensionStatus.js';

const L = localize('install-package-modal');

export function renderExtensionSummary(extensions, selectedCount) {
    const counts = countStatuses(extensions);
    return (
        `<strong>${L`Selected to install: ${selectedCount}`}</strong>
        <small>${L`New: ${counts.new}`} · ${L`Updated: ${counts.updated}`} ·
            ${L`Outdated: ${counts.outdated}`} · ${L`Installed: ${counts.installed}`} ·
            ${L`Incompatible: ${counts.incompatible}`}</small>`
    );
}
