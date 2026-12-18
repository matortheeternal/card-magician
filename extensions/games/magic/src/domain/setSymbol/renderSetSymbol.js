import DOMPurify from 'dompurify';
import rarityPresets, {
    RARITY_GRADIENT_OFFSETS, symbolVariants
} from './rarityPresets.js';

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
const LENGTH_PATTERN = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z%]*)$/i;

const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFS_ANCESTOR_SELECTOR = 'defs, mask, clipPath, pattern';
const NON_GEOMETRY_TAGS = new Set([
    'defs', 'style', 'title', 'desc', 'mask', 'clipPath', 'pattern', 'filter'
]);
const ROOT_PAINT_PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-linejoin'];
const OFFSETS = RARITY_GRADIENT_OFFSETS.map(
    offset => `${Number((offset * 100).toFixed(6))}%`
);
const symbolPresets = [...rarityPresets, ...symbolVariants];
let nextId = 0;

function safeColor(value, fallback) {
    return HEX_COLOR_PATTERN.test(value ?? '') ? value : fallback;
}

function getProperty(element, name) {
    return element.style?.getPropertyValue(name)?.trim()
        || element.getAttribute(name)?.trim()
        || '';
}

function isActivePaint(value) {
    return Boolean(value && value !== 'none' && value !== 'inherit');
}

function parseLength(value) {
    const match = LENGTH_PATTERN.exec(value);
    if (!match) return null;
    return { number: Number(match[1]), unit: match[2] };
}

function formatNumber(value) {
    return Number(value.toFixed(6)).toString();
}

function resolveLength(value, box) {
    const parsed = parseLength(value);
    if (!parsed) return 0;
    if (!parsed.unit || parsed.unit.toLowerCase() === 'px') return parsed.number;
    if (parsed.unit === '%' && box.width > 0 && box.height > 0)
        return (parsed.number / 100) * Math.hypot(box.width, box.height) / Math.SQRT2;
    return 0;
}

function parseSvg(svgText) {
    if (typeof svgText !== 'string' || !svgText.trim()) return null;
    const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
    const svg = doc.documentElement;
    if (svg.localName !== 'svg' || doc.querySelector('parsererror')) return null;
    if (!svg.namespaceURI) {
        svg.setAttribute('xmlns', SVG_NS);
        return parseSvg(new XMLSerializer().serializeToString(svg));
    }
    return svg;
}

function renameIds(svg, prefix) {
    const ids = new Map();
    for (const element of [svg, ...svg.querySelectorAll('[id]')]) {
        if (!element.id) continue;
        const id = `${prefix}-${ids.size}`;
        ids.set(element.id, id);
        element.id = id;
    }
    return ids;
}

function rewriteIdReferences(value, ids) {
    for (const [oldId, id] of ids) {
        value = value.replaceAll(`url(#${oldId})`, `url(#${id})`);
        if (value === `#${oldId}`) value = `#${id}`;
    }
    return value;
}

function updateIdReferences(svg, ids) {
    for (const element of [svg, ...svg.querySelectorAll('*')]) {
        for (const attribute of [...element.attributes]) {
            element.setAttribute(
                attribute.name, rewriteIdReferences(attribute.value, ids)
            );
        }
    }
}

function prepareSvg(svg, prefix) {
    for (const metadata of svg.querySelectorAll('metadata')) metadata.remove();
    const ids = renameIds(svg, prefix);
    updateIdReferences(svg, ids);
}

function rarityPalette(preset) {
    const outline = safeColor(preset.outline, '#ffffff');
    const colors = OFFSETS.map(
        (_, index) => safeColor(preset[`g${index + 1}`], '#000000')
    );
    return { outline, colors };
}

function replacePaint(element, paint, color) {
    const value = getProperty(element, paint);
    if (!isActivePaint(value)) return;
    element.setAttribute(paint, color);
    element.style?.removeProperty(paint);
}

function hasStroke(svg) {
    for (const element of [svg, ...svg.querySelectorAll('*')]) {
        if (element.closest(DEFS_ANCESTOR_SELECTOR)) continue;
        if (isActivePaint(getProperty(element, 'stroke'))) return true;
    }
    return false;
}

function inheritedProperty(element, name, inherited) {
    const value = getProperty(element, name);
    return value && value !== 'inherit' ? value : inherited;
}

function maxEffectiveStrokeWidth(svg, box) {
    let max = 0;
    function walk(element, inheritedStroke, inheritedWidth) {
        if (NON_GEOMETRY_TAGS.has(element.localName)) return;
        const stroke = inheritedProperty(element, 'stroke', inheritedStroke);
        const width = inheritedProperty(element, 'stroke-width', inheritedWidth);
        if (isActivePaint(stroke))
            max = Math.max(max, resolveLength(width || '1', box));
        for (const child of element.children)
            walk(child, stroke, width);
    }
    walk(svg, 'none', '');
    return max;
}

function expandViewBox(svg, padding) {
    if (!(padding > 0)) return;
    const box = svg.viewBox.baseVal;
    if (!(box.width > 0 && box.height > 0)) return;
    const x = formatNumber(box.x - padding);
    const y = formatNumber(box.y - padding);
    const width = formatNumber(box.width + padding * 2);
    const height = formatNumber(box.height + padding * 2);
    svg.setAttribute('viewBox', `${x} ${y} ${width} ${height}`);
}

function hasAncestorStrokeWidth(element, stopAt) {
    let current = element.parentElement;
    while (current) {
        if (parseLength(getProperty(current, 'stroke-width'))) return true;
        if (current === stopAt) break;
        current = current.parentElement;
    }
    return false;
}

function doubleStrokeWidth(element, group, hadStroke) {
    const parsed = parseLength(getProperty(element, 'stroke-width'));
    if (parsed) {
        element.setAttribute(
            'stroke-width', `${formatNumber(parsed.number * 2)}${parsed.unit}`
        );
        element.style?.removeProperty('stroke-width');
        return;
    }
    if (hadStroke && !hasAncestorStrokeWidth(element, group)) {
        element.setAttribute('stroke-width', '2');
        element.style?.removeProperty('stroke-width');
    }
}

function transferRootPaint(svg, outlineGroup, fillGroup) {
    for (const prop of ROOT_PAINT_PROPS) {
        const value = getProperty(svg, prop);
        if (!value) continue;
        outlineGroup.setAttribute(prop, value);
        fillGroup.setAttribute(prop, value);
        svg.removeAttribute(prop);
        svg.style?.removeProperty(prop);
    }
}

function styleOutlineLayer(group, outline) {
    for (const element of [group, ...group.querySelectorAll('*')]) {
        if (element.closest(DEFS_ANCESTOR_SELECTOR)) continue;
        const hadStroke = isActivePaint(getProperty(element, 'stroke'));
        replacePaint(element, 'fill', outline);
        replacePaint(element, 'stroke', outline);
        doubleStrokeWidth(element, group, hadStroke);
        if (getProperty(element, 'stroke-linejoin')) {
            element.setAttribute('stroke-linejoin', 'round');
            element.style?.removeProperty('stroke-linejoin');
        }
    }
    if (!getProperty(group, 'fill'))
        group.setAttribute('fill', outline);
    group.setAttribute('stroke-linejoin', 'round');
}

function styleFillLayer(group, gradientId) {
    const fill = `url(#${gradientId})`;
    for (const element of [group, ...group.querySelectorAll('*')]) {
        if (element.closest(DEFS_ANCESTOR_SELECTOR)) continue;
        replacePaint(element, 'fill', fill);
        replacePaint(element, 'stroke', 'none');
    }
    if (!getProperty(group, 'fill'))
        group.setAttribute('fill', fill);
    group.setAttribute('stroke', 'none');
}

function styleLayeredGeometry(svg, prefix, gradientId, outline) {
    const padding = maxEffectiveStrokeWidth(svg, svg.viewBox.baseVal) / 2;
    const doc = svg.ownerDocument;
    const outlineGroup = doc.createElementNS(SVG_NS, 'g');
    const fillGroup = doc.createElementNS(SVG_NS, 'g');
    outlineGroup.setAttribute('class', 'set-symbol-outline');
    fillGroup.setAttribute('class', 'set-symbol-fill');

    const geometry = [...svg.children].filter(
        child => !NON_GEOMETRY_TAGS.has(child.localName)
    );
    for (const child of geometry) {
        outlineGroup.append(child.cloneNode(true));
        fillGroup.append(child);
    }

    transferRootPaint(svg, outlineGroup, fillGroup);
    const outlineIds = renameIds(outlineGroup, `${prefix}-outline`);
    updateIdReferences(outlineGroup, outlineIds);
    styleOutlineLayer(outlineGroup, outline);
    styleFillLayer(fillGroup, gradientId);

    svg.append(outlineGroup, fillGroup);
    expandViewBox(svg, padding);
}

function styleGeometry(svg, prefix, gradientId, outline) {
    for (const flood of svg.querySelectorAll('feFlood'))
        replacePaint(flood, 'flood-color', outline);
    if (hasStroke(svg)) {
        styleLayeredGeometry(svg, prefix, gradientId, outline);
        return;
    }
    const fill = `url(#${gradientId})`;
    for (const element of [svg, ...svg.querySelectorAll('*')]) {
        if (element.closest(DEFS_ANCESTOR_SELECTOR)) continue;
        replacePaint(element, 'fill', fill);
    }
    if (!svg.hasAttribute('fill') && !svg.style.fill)
        svg.setAttribute('fill', fill);
}

function createGradient(doc, id, colors) {
    const gradient = doc.createElementNS(SVG_NS, 'linearGradient');
    const attributes = { id, x1: '0%', y1: '0%', x2: '100%', y2: '100%' };
    for (const [name, value] of Object.entries(attributes))
        gradient.setAttribute(name, value);
    for (const [index, offset] of OFFSETS.entries()) {
        const stop = doc.createElementNS(SVG_NS, 'stop');
        stop.setAttribute('offset', offset);
        stop.setAttribute('stop-color', colors[index]);
        gradient.append(stop);
    }
    return gradient;
}

function addRarityGradient(svg, id, colors) {
    const doc = svg.ownerDocument;
    const defs = doc.createElementNS(SVG_NS, 'defs');
    defs.append(createGradient(doc, id, colors));
    svg.prepend(defs);
}

function applyPalette(svg, preset) {
    const prefix = `set-rarity-${++nextId}`;
    prepareSvg(svg, prefix);
    const palette = rarityPalette(preset);
    const gradientId = `${prefix}-paint`;
    styleGeometry(svg, prefix, gradientId, palette.outline);
    addRarityGradient(svg, gradientId, palette.colors);
}

export function renderSetSymbol(source, rarity = 'common') {
    const preset = symbolPresets.find(r => r.id === rarity) ?? rarityPresets[0];
    const clean = DOMPurify.sanitize(source ?? '', {
        USE_PROFILES: { svg: true, svgFilters: true }
    });
    const svg = parseSvg(clean);
    if (!svg) return '';

    applyPalette(svg, preset);
    svg.classList.add('set-icon', `rarity-${preset.id}`);
    const box = svg.viewBox.baseVal;
    if (box.width > 0 && box.height > 0) {
        svg.setAttribute('width', box.width.toString());
        svg.setAttribute('height', box.height.toString());
    }
    return new XMLSerializer().serializeToString(svg);
}
