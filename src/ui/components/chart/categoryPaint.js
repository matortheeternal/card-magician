const SVG_NS = 'http://www.w3.org/2000/svg';
const percentage = offset => `${Number((offset * 100).toFixed(6))}%`;

export function seriesColor(color) {
    if (!color) return 'var(--ltc-color-primary-600)';
    return `color-mix(in srgb, ${color}, black var(--cm-chart-shade))`;
}

export function categoryBackground(category) {
    if (!category.gradient?.length)
        return seriesColor(category.color);
    const stops = category.gradient.map(stop => (
        `${seriesColor(stop.color)} ${percentage(stop.offset)}`
    ));
    return `linear-gradient(135deg, ${stops.join(', ')})`;
}

export function svgCategoryPaint(svg, category, id) {
    if (!category.gradient?.length)
        return seriesColor(category.color);
    let defs = svg.querySelector('defs');
    if (!defs) {
        defs = document.createElementNS(SVG_NS, 'defs');
        svg.prepend(defs);
    }
    const gradient = document.createElementNS(SVG_NS, 'linearGradient');
    for (const [name, value] of Object.entries({
        id, x1: '0%', y1: '0%', x2: '100%', y2: '100%'
    })) gradient.setAttribute(name, value);
    for (const { color, offset } of category.gradient) {
        const stop = document.createElementNS(SVG_NS, 'stop');
        stop.setAttribute('offset', percentage(offset));
        stop.setAttribute('stop-color', seriesColor(color));
        gradient.appendChild(stop);
    }
    defs.appendChild(gradient);
    return `url(#${id})`;
}
