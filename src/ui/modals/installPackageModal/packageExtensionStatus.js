const L = localize('install-package-modal');

const statuses = [{
    id: 'incompatible',
    matches: extension => !extension.isCompatible,
    variant: 'danger',
    label: () => L`Incompatible`
}, {
    id: 'new',
    matches: extension => extension.isNew,
    variant: 'success',
    label: () => L`New`
}, {
    id: 'outdated',
    matches: extension => extension.isOutdated,
    variant: 'danger',
    label: () => L`Outdated`
}, {
    id: 'installed',
    matches: extension => !extension.canInstall,
    variant: 'primary',
    label: () => L`Installed`
}, {
    id: 'updated',
    matches: () => true,
    variant: 'primary',
    label: () => L`Updated`
}];

export function packageExtensionStatus(extension) {
    return statuses.find(status => status.matches(extension));
}

export function countStatuses(extensions) {
    const counts = Object.fromEntries(statuses.map(status => [status.id, 0]));
    for (const extension of extensions) counts[packageExtensionStatus(extension).id]++;
    return counts;
}
