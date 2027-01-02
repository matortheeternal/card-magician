import {
    extractImageUrl, getLayerValue, getOriginRect, parseStylesToFloat,
    placeImageLayer, splitCssList
} from './imageLayers.js';
import { loadLayerImage } from './loadLayerImage.js';

const borderRadiusKeys = [
    'borderTopLeftRadius', 'borderTopRightRadius',
    'borderBottomRightRadius', 'borderBottomLeftRadius'
];

function drawBackgroundColor(ctx, style) {
    ctx.fillStyle = style.backgroundColor;
    ctx.fill();
}

async function drawBackgroundImage(ctx, elementRect, rootRect, style, layer) {
    const originRect = getOriginRect(elementRect, style, layer.origin);
    const img = await loadLayerImage(ctx, layer, originRect);
    const { x, y, width, height } = placeImageLayer(img, originRect, rootRect, layer);

    if (layer.repeat === 'no-repeat') {
        ctx.drawImage(img, x, y, width, height);
        return;
    }

    const pattern = ctx.createPattern(img, layer.repeat);
    if (!pattern) {
        ctx.drawImage(img, x, y, width, height);
        return;
    }

    const matrix = new DOMMatrix();
    matrix.translateSelf(x, y);
    if (width !== img.width || height !== img.height)
        matrix.scaleSelf(width / img.width, height / img.height);
    pattern.setTransform(matrix);

    ctx.fillStyle = pattern;
    ctx.fillRect(
        originRect.left - rootRect.left,
        originRect.top - rootRect.top,
        originRect.width,
        originRect.height
    );
}

async function drawBackgroundImages(ctx, elementRect, rootRect, style) {
    const images = splitCssList(style.backgroundImage);
    const positions = splitCssList(style.backgroundPosition);
    const sizes = splitCssList(style.backgroundSize);
    const repeats = splitCssList(style.backgroundRepeat);
    const origins = splitCssList(style.backgroundOrigin);

    for (let i = images.length - 1; i >= 0; i--) {
        const url = extractImageUrl(images[i]);
        if (!url) continue;
        await drawBackgroundImage(ctx, elementRect, rootRect, style, {
            url,
            position: getLayerValue(positions, i, '0% 0%'),
            size: getLayerValue(sizes, i, 'auto'),
            repeat: getLayerValue(repeats, i, 'repeat'),
            origin: getLayerValue(origins, i, 'padding-box')
        });
    }
}

export async function drawBackground(ctx, element, style, rootRect) {
    const elementRect = element.getBoundingClientRect();
    const radius = parseStylesToFloat(style, borderRadiusKeys);

    ctx.save();
    try {
        ctx.beginPath();
        const radii = [
            radius.borderTopLeftRadius,
            radius.borderTopRightRadius,
            radius.borderBottomRightRadius,
            radius.borderBottomLeftRadius
        ];
        ctx.roundRect(
            elementRect.left - rootRect.left,
            elementRect.top - rootRect.top,
            elementRect.width,
            elementRect.height,
            radii
        );
        ctx.clip();
        drawBackgroundColor(ctx, style);
        await drawBackgroundImages(ctx, elementRect, rootRect, style);
    } finally {
        ctx.restore();
    }
}
