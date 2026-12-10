import { renderExtensionChangeRow } from './extensionChangeRow.js';

const L = localize('extension-change-list');

const GROUPS = [
    { category: 'games', label: L`Games` },
    { category: 'cardparts', label: L`Cardparts` },
    { category: 'templates', label: L`Templates` },
    { category: 'cardskins', label: L`Cardskins` },
    { category: 'exporters', label: L`Exporters` }
];

function byName(left, right) {
    return left[1].name.localeCompare(right[1].name, undefined, {
        numeric: true, sensitivity: 'base'
    });
}

function renderGroup(changes, group) {
    const rows = [];
    let hasAvailable = false;
    for (const [index, change] of [...changes.entries()].sort(byName)) {
        if (change.category !== group.category) continue;
        rows.push(renderExtensionChangeRow(change, index));
        hasAvailable ||= !change.isUnavailable;
    }
    if (!rows.length) return '';
    const unavailable = hasAvailable ? '' : 'data-unavailable';
    return `<section ${unavailable} aria-labelledby="extension-group-${group.category}">
        <h3 id="extension-group-${group.category}">${group.label}</h3>
        ${rows.join('')}
    </section>`;
}

export function renderExtensionGroups(changes) {
    return GROUPS.map(group => renderGroup(changes, group)).join('');
}
