import { isOutOfDate, isRecentlyUpdated }
    from '../../../domain/extensions/extensionMetadata.js';

const L = localize('extensions');

const badges = [{
    matches: isOutOfDate,
    variant: 'primary',
    label: () => L`Update available`
}, {
    matches: row => !row.installed,
    variant: 'warning',
    label: () => L`Not installed`
}, {
    matches: row => isRecentlyUpdated(row),
    variant: 'success',
    label: () => L`New`
}];

export function extensionBadges(row) {
    return badges.filter(badge => badge.matches(row));
}
