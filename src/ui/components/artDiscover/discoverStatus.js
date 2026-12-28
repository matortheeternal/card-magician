const L = localize('art-discover');

const COUNT_LABELS = {
    artworks: (shown, total) => L`Showing ${shown} / ${total} images`,
    artists: (shown, total) => L`Showing ${shown} / ${total} artists`
};

export function discoverStatus({ mode, items, total, tookMs, hasAnswer }) {
    if (!hasAnswer) return '';
    return [
        COUNT_LABELS[mode](items.length.toLocaleString(), total.toLocaleString()),
        L`${tookMs.toLocaleString()} ms`
    ].join(' · ');
}
