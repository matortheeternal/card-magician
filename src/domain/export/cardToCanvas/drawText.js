function hasText(node) {
    return Boolean(node.nodeValue && node.nodeValue.trim());
}

function getFirstTextShadow(textShadow) {
    let depth = 0;
    for (let i = 0; i < textShadow.length; i++) {
        if (textShadow[i] === '(') depth++;
        if (textShadow[i] === ')') depth--;
        if (textShadow[i] === ',' && depth === 0)
            return textShadow.slice(0, i);
    }
    return textShadow;
}

function applyTextShadow(ctx, style) {
    ctx.shadowColor = 'transparent';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.shadowBlur = 0;

    if (!style.textShadow || style.textShadow === 'none') return;
    const number = '(-?(?:\\d+(?:\\.\\d*)?|\\.\\d+))';
    const shadow = getFirstTextShadow(style.textShadow).trim();
    const match = shadow.match(new RegExp(
        `^(.+?)\\s+${number}px\\s+${number}px(?:\\s+${number}px)?$`
    ));
    if (!match) return;

    const { a, b, c, d } = ctx.getTransform();
    const offsetX = parseFloat(match[2]);
    const offsetY = parseFloat(match[3]);
    ctx.shadowColor = match[1];
    ctx.shadowOffsetX = a * offsetX + c * offsetY;
    ctx.shadowOffsetY = b * offsetX + d * offsetY;
    ctx.shadowBlur = parseFloat(match[4] || '0') * Math.sqrt(Math.abs(a * d - b * c));
}

function applyFontStyle(ctx, style) {
    ctx.fillStyle = style.color;
    ctx.fontKerning = style.fontKerning;
    ctx.font = [
        style.fontStyle,
        style.fontWeight,
        style.fontSize,
        style.fontFamily
    ].filter(Boolean).join(' ');
    applyTextShadow(ctx, style);
}

function segmentGraphemes(text) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    const segmentData = segmenter.segment(text);
    return Array.from(segmentData, ({ index, segment }) => ({
        start: index,
        end: index + segment.length
    }));
}

function newTextUnit(textNode, grapheme, range) {
    const { start, end } = grapheme;
    range.setStart(textNode, start);
    range.setEnd(textNode, end);
    const rects = Array.from(range.getClientRects());
    return { rects, start, end };
}

/**
 * @method
 * @name getTextUnits
 * @description This renderer does not support BiDi text currently. Multiple rects
 *              on the same line and in the same text node are treated as a single
 *              drawable unit.
 * @param {Node} textNode
 * @returns {Array<object>}
 */
function getTextUnits(textNode) {
    const range = document.createRange();
    const textUnits = [];
    for (const grapheme of segmentGraphemes(textNode.data))
        textUnits.push(newTextUnit(textNode, grapheme, range));
    return textUnits;
}

const OVERFLOW_EPSILON = 0.5;
const ELLIPSIS = '…';

function getBounds(rects) {
    return rects.reduce((bounds, rect) => {
        bounds.x = Math.min(rect.left, bounds.x);
        bounds.y = Math.min(rect.top, bounds.y);
        bounds.right = Math.max(rect.right, bounds.right);
        return bounds;
    }, { x: Number.MAX_VALUE, y: Number.MAX_VALUE, right: -Number.MAX_VALUE });
}

function isOverflowClipped(value) {
    return value === 'hidden' || value === 'clip';
}

// The box whose `text-overflow: ellipsis` applies to this text: the nearest
// `overflow: hidden` ancestor reached through inline elements only. Only
// single-line, no-wrap boxes are supported; their text is cut off at the
// content edge. Nothing else is clipped (see cardToCanvas.js).
function findEllipsisBox(textNode, style) {
    let el = textNode.parentElement;
    let elStyle = style;
    while (el) {
        if (isOverflowClipped(elStyle.overflowX))
            return elStyle.textOverflow === 'ellipsis' ? { el, style: elStyle } : null;
        if (elStyle.display !== 'inline') return null;
        el = el.parentElement;
        if (el) elStyle = getComputedStyle(el);
    }
    return null;
}

function getContentRight(el, style) {
    const rect = el.getBoundingClientRect();
    const borderRight = parseFloat(style.borderRightWidth) || 0;
    const paddingRight = parseFloat(style.paddingRight) || 0;
    return rect.right - borderRight - paddingRight;
}

function transformText(text, style) {
    if (style.textTransform === 'uppercase') return text.toUpperCase();
    if (style.textTransform === 'lowercase') return text.toLowerCase();
    return text;
}

const baselines = new Map();
function computeBaseline(ctx) {
    if (baselines.has(ctx.font))
        return baselines.get(ctx.font);
    const baseline = ctx.measureText('Hg').fontBoundingBoxAscent;
    baselines.set(ctx.font, baseline);
    return baseline;
}

function getEllipsisLimit(ctx, textNode, style, segments) {
    const ellipsisBox = findEllipsisBox(textNode, style);
    if (!ellipsisBox) return null;
    const contentRight = getContentRight(ellipsisBox.el, ellipsisBox.style);
    const maxRight = segments.reduce(
        (max, { rects }) => Math.max(max, getBounds(rects).right),
        -Infinity
    );
    if (maxRight <= contentRight + OVERFLOW_EPSILON) return null;
    return { contentRight, cutoffX: contentRight - ctx.measureText(ELLIPSIS).width };
}

function drawEllipsis(ctx, limit, x, lastRight, y, baseline, rootRect) {
    if (x >= limit.contentRight) return;
    const ellipsisX = lastRight ?? x;
    ctx.fillText(ELLIPSIS, ellipsisX - rootRect.left, y - rootRect.top + baseline);
}

export function drawText(ctx, textNode, style, rootRect) {
    if (!hasText(textNode)) return;
    applyFontStyle(ctx, style);
    const baseline = computeBaseline(ctx);
    ctx.textBaseline = 'alphabetic';

    const segments = getTextUnits(textNode).filter(({ rects }) => rects.length > 0);
    if (!segments.length) return;

    const limit = getEllipsisLimit(ctx, textNode, style, segments);
    let lastRight = null;
    for (const { rects, start, end } of segments) {
        const { x, y, right } = getBounds(rects);
        if (limit && right > limit.cutoffX + OVERFLOW_EPSILON) {
            drawEllipsis(ctx, limit, x, lastRight, y, baseline, rootRect);
            break;
        }
        const text = transformText(textNode.nodeValue.substring(start, end), style);
        ctx.fillText(text, x - rootRect.left, y - rootRect.top + baseline);
        lastRight = right;
    }
}
