import { drawImage, drawSvg } from './drawImage.js';
import { drawText } from './drawText.js';
import { drawBackground } from './drawBackground.js';
import { drawBorder } from './drawBorder.js';
import drawListMarker from './drawListMarker.js';
import { drawFiltered, hasFilter } from './drawFiltered.js';
import { hasMask, paintMasked } from './drawMask.js';

/**
 * Paints card faces onto a canvas from their DOM and computed styles.
 *
 * cardToCanvas supports a subset of CSS, enough for card templates. Of the
 * properties that hide overflowing content it supports only:
 *
 * - `text-overflow: ellipsis` on single-line boxes that do not wrap
 *   (`white-space: nowrap; overflow: hidden; text-overflow: ellipsis`). Text in
 *   such a box, or in inline elements inside it, is cut off at the box's
 *   content edge and ends with an ellipsis (see drawText.js). Only text is cut
 *   off; images, backgrounds and child boxes are painted in full.
 * - `overflow: hidden` (or `clip`) on a shadow-root host, which clips
 *   everything painted inside that shadow root to the host's box.
 *
 * `overflow: hidden` on any other element is not honored: content that
 * overflows it is painted. Templates must size or wrap their content so that
 * it fits, or use the ellipsis rule above for text.
 *
 * `filter` is honored on any HTML element and applies to everything inside it.
 * Only the first `text-shadow` is painted, and text strokes are not painted.
 * Outline text and symbols with a chain of `drop-shadow` filters instead.
 *
 * `mask-image` is supported for `url()` images with `mask-size`,
 * `mask-position`, `mask-origin` and `mask-mode` (`alpha` or `luminance`).
 * Mask images are drawn once, as if `mask-repeat: no-repeat` were set, and
 * several mask layers are combined as if `mask-composite: add` were set.
 */

function isHidden(node, style) {
    return style.display === 'none'
        || style.visibility === 'hidden'
        || node.tagName === 'STYLE';
}

function findAllShadowRoots(startElement) {
    if (startElement.tagName === 'CM-CARD-FACE')
        return [startElement.shadowRoot];
    return Array.from(startElement.querySelectorAll('cm-card-face')).filter(node => {
        return node.shadowRoot?.mode === 'open';
    }).map(node => node.shadowRoot);
}

function generatesBox(style) {
    return style.display !== 'contents';
}

function getZIndex(style) {
    if (!generatesBox(style)) return 0;
    const zIndex = parseInt(style.zIndex, 10);
    const res = isNaN(zIndex) ? 0 : zIndex;
    if (res !== 0) return res;
    return style.position !== 'static' ? 0.5 : 0;
}

async function paintNode(node, style, ctx, rootRect) {
    if (isHidden(node, style)) return;
    if (style.background !== 'none')
        await drawBackground(ctx, node, style, rootRect);
    drawBorder(ctx, node, style, rootRect);
    if (node instanceof SVGElement)
        await drawSvg(ctx, node, rootRect);
    if (node instanceof Image)
        await drawImage(ctx, node, style, rootRect);
    if (style.display === 'list-item')
        await drawListMarker(ctx, node, style, rootRect);
    for (const child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE)
            drawText(ctx, child, style, rootRect);
    }
}

function resolveChildNodes(parent) {
    if (parent.tagName === 'svg') return [];
    const childNodes = [];
    Array.from(parent.children).forEach(node => {
        if (node.tagName === 'STYLE') return;
        childNodes.push({ node, style: getComputedStyle(node) });
    });
    return childNodes;
}

async function paintContent(transforms, { node, style }, ctx, rootRect) {
    await paintNode(node, style, ctx, rootRect);
    if (node.children.length && createsStackingContext(transforms, node, style))
        await paintChildren(transforms, node, ctx, rootRect);
}

async function paintFiltered(transforms, element, ctx, rootRect) {
    if (!hasFilter(element.style))
        return paintContent(transforms, element, ctx, rootRect);
    await drawFiltered(
        ctx, element.style,
        layer => paintContent(transforms, element, layer, rootRect)
    );
}

async function paintElement(transforms, element, ctx, rootRect) {
    if (!hasMask(element.style))
        return paintFiltered(transforms, element, ctx, rootRect);
    await paintMasked(ctx, element.node, element.style, rootRect, layerCtx => (
        paintFiltered(transforms, element, layerCtx, rootRect)
    ));
}

async function paintElements(transforms, groupedNodes, ctx, rootRect) {
    const nodes = Array.from(groupedNodes.keys())
        .sort((a, b) => a - b)
        .map(key => groupedNodes.get(key))
        .flat();

    for (const { node, style } of nodes) {
        ctx.save();

        const opacity = parseFloat(style.opacity);
        if (!isNaN(opacity) && opacity < 1)
            ctx.globalAlpha *= opacity;

        const transform = transforms.get(node)?.transform || 'none';
        if (transform !== 'none') {
            const mtx = transforms.get(node).resolvedTransform;
            ctx.transform(mtx.a, mtx.b, mtx.c, mtx.d, mtx.e, mtx.f);
        }

        await paintElement(transforms, { node, style }, ctx, rootRect);
        ctx.restore();
    }
}

function createsStackingContext(transforms, node, style) {
    if (!generatesBox(style)) return false;
    const transform = transforms.get(node)?.transform || 'none';
    return (style.position !== 'static' && style.zIndex !== 'auto')
        || parseFloat(style.opacity) < 1
        || hasFilter(style)
        || transform !== 'none'
        || hasMask(style);
}

function stackNodes(transforms, elementNodes, groupedNodes) {
    elementNodes.forEach(element => {
        const zIndex = getZIndex(element.style);
        if (!groupedNodes.has(zIndex))
            groupedNodes.set(zIndex, []);
        groupedNodes.get(zIndex).push(element);
        if (createsStackingContext(transforms, element.node, element.style)) return;
        const stack = new Map();
        stackNodes(transforms, resolveChildNodes(element.node), stack);
        const orderedKeys = Array.from(stack.keys()).sort((a, b) => a - b);
        for (const key of orderedKeys) {
            if (!groupedNodes.has(key))
                groupedNodes.set(key, []);
            const fixedKey = key < zIndex ? zIndex : key;
            groupedNodes.get(fixedKey).push(...stack.get(key));
        }
    });
}

async function paintChildren(transforms, parent, ctx, rootRect) {
    const elementNodes = resolveChildNodes(parent);
    const groupedNodes = new Map();
    stackNodes(transforms, elementNodes, groupedNodes);
    await paintElements(transforms, groupedNodes, ctx, rootRect);
}

function resolveTransform(transform, origin, node, rootRect) {
    const [originX, originY] = origin.split(' ').map(parseFloat);
    const rect = node.getBoundingClientRect();
    const x = rect.left - rootRect.left + originX;
    const y = rect.top - rootRect.top + originY;

    return new DOMMatrix()
        .translate(x, y)
        .multiply(new DOMMatrix(transform))
        .translate(-x, -y);
}

function removeTransforms(transforms, node, rootRect) {
    if (node.tagName === 'svg') return;
    if (node instanceof Element) {
        const style = getComputedStyle(node);
        const transform = style?.transform || 'none';
        if (transform !== 'none') {
            node.style.transform = 'none';
            transforms.set(node, {
                resolvedTransform: resolveTransform(
                    transform, style.transformOrigin, node, rootRect
                ),
                transform,
            });
        }
    }
    Array.from(node.children).forEach(
        node => removeTransforms(transforms, node, rootRect)
    );
}

function applyTransforms(transforms) {
    for (const [key, val] of transforms)
        key.style.transform = val.transform;
    transforms.clear();
}

async function paintShadowRoot(transforms, shadowRoot, ctx, root, rootRect) {
    const host = shadowRoot.host;
    const hostStyle = host && host !== root ? getComputedStyle(host) : null;
    const shouldClip = hostStyle && (
        hostStyle.overflow === 'hidden' || hostStyle.overflow === 'clip'
    );
    if (!shouldClip)
        return paintChildren(transforms, shadowRoot, ctx, rootRect);
    ctx.save();
    const hostRect = host.getBoundingClientRect();
    ctx.beginPath();
    ctx.rect(
        hostRect.left - rootRect.left,
        hostRect.top - rootRect.top,
        hostRect.width,
        hostRect.height
    );
    ctx.clip();
    await paintChildren(transforms, shadowRoot, ctx, rootRect);
    ctx.restore();
}

const FLOAT32_STEP = 1 + 2 ** -23;

function coverScale(target, source) {
    if (source <= 0 || target <= 0) return 0;
    const source32 = Math.fround(source);
    let scale = Math.fround(target / source);
    while (Math.fround(source32 * scale) < target)
        scale = Math.fround(scale * FLOAT32_STEP);
    return scale;
}

function canvasSize(rootRect, { scale = 2, width, height }) {
    const factor = width ? width / rootRect.width : scale;
    return {
        width: width ?? Math.round(rootRect.width * factor),
        height: height ?? Math.round(rootRect.height * factor)
    };
}

export async function cardToCanvas(root, options = {}) {
    const rootRect = root.getBoundingClientRect();
    const size = canvasSize(rootRect, options);

    const transforms = new Map();
    findAllShadowRoots(root).forEach(
        node => removeTransforms(transforms, node, rootRect)
    );

    const canvas = document.createElement('canvas');

    canvas.width = size.width;
    canvas.height = size.height;

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(
        coverScale(canvas.width, rootRect.width),
        coverScale(canvas.height, rootRect.height)
    );
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (const shadowRoot of findAllShadowRoots(root))
        await paintShadowRoot(transforms, shadowRoot, ctx, root, rootRect);

    applyTransforms(transforms);

    return canvas;
}
