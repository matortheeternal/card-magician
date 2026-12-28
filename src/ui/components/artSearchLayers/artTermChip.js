import { esc, escapeHTML } from '../../../shared/htmlUtils.js';

const L = localize('art-search-layers');

const TERM_LABELS = {
    color: ({ label }) => L`Color: ${label}`,
    type: ({ label }) => L`Type: ${label}`,
    subtype: ({ label }) => L`Subtype: ${label}`,
    canonSubtype: ({ label, count }) => {
        return L`Like canon ${label} (${count.toLocaleString()})`;
    },
    set: ({ label, count }) => L`Like set ${label} (${count.toLocaleString()})`,
    card: ({ label }) => L`Like ${label}`,
    artist: ({ label }) => L`By ${label}`,
    tag: ({ label }) => L`Tag: ${label}`,
    like: () => L`Like this image`,
    image: () => L`Like your image`,
    project: ({ label }) => L`Project ${label}`,
    text: ({ label }) => `“${label}”`,
    unknown: ({ label }) => L`Not understood: ${label}`
};

const VARIANTS = { unknown: 'warning', text: 'neutral', project: 'success' };

function termLabel(term) {
    const label = TERM_LABELS[term.kind]?.(term) ?? term.label;
    return term.isNegated ? L`Not ${label}` : label;
}

function termVariant(term) {
    if (term.isNegated) return 'danger';
    return VARIANTS[term.kind] ?? 'primary';
}

function renderImage(url) {
    return `<img data-slot="prefix" src="${esc(url)}" alt="" loading="lazy">`;
}

export function renderTermChip(term) {
    return `<ltc-tag size="small" pill color="${termVariant(term)}"
        title="${esc(term.query)}">
        ${term.images.map(renderImage).join('')}
        ${escapeHTML(termLabel(term))}
    </ltc-tag>`;
}

export function renderPlainChip(query) {
    return `<ltc-tag size="small" pill>${escapeHTML(query)}</ltc-tag>`;
}
