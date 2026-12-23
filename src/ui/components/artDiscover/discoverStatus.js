import { FILTERABLE_CATEGORIES } from '../../../domain/artSources/artCategories.js';
import { artCategoryLabel } from '../artDiscoverFilters/artCategoryLabels.js';

const L = localize('art-discover');

const COUNT_LABELS = {
    artworks: (shown, total) => L`Showing ${shown} / ${total} images`,
    artists: (shown, total) => L`Showing ${shown} / ${total} artists`
};

function hiddenLabel(hidden) {
    const parts = FILTERABLE_CATEGORIES
        .filter(id => hidden[id])
        .map(id => [hidden[id].toLocaleString(), artCategoryLabel(id).toLowerCase()])
        .map(part => part.join(' '));
    return parts.length ? L`Hidden: ${parts.join(', ')}` : '';
}

export function discoverStatus({ mode, items, total, hidden, tookMs, hasAnswer }) {
    if (!hasAnswer) return '';
    return [
        COUNT_LABELS[mode](items.length.toLocaleString(), total.toLocaleString()),
        hiddenLabel(hidden),
        L`${tookMs.toLocaleString()} ms`
    ].filter(Boolean).join(' · ');
}
