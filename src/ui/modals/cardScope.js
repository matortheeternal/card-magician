const L = localize('automate-modal');

export function scopeField() {
    return { id: 'scope', label: L`Apply to`, type: 'select', compact: true, options: [
        { id: 'selection', name: L`Selected cards` },
        { id: 'shown', name: L`Cards in the filtered list` },
        { id: 'all', name: L`All project cards` }
    ] };
}

export default function targetCards(project, scope) {
    if (scope === 'all') return [...project.cards];
    const list = document.querySelector('cm-card-list')?.listView;
    const rows = scope === 'shown' ? list?.activeRows : list?.selection;
    return rows?.map(row => row.original).filter(card => !card.isSkeletonSlot) ?? [];
}
