import { luminanceToAlpha } from '../../graphics/luminanceToAlpha.js';
import {
    extractImageUrl, getLayerValue, getOriginRect, placeImageLayer, splitCssList
} from './imageLayers.js';
import { loadLayerImage } from './loadLayerImage.js';

function maskUrls(style) {
    return splitCssList(style.maskImage).map(css => extractImageUrl(css));
}

export function hasMask(style) {
    return maskUrls(style).some(Boolean);
}

function createLayer(ctx) {
    const canvas = document.createElement('canvas');
    canvas.width = ctx.canvas.width;
    canvas.height = ctx.canvas.height;
    const layerCtx = canvas.getContext('2d');
    layerCtx.imageSmoothingEnabled = ctx.imageSmoothingEnabled;
    layerCtx.imageSmoothingQuality = ctx.imageSmoothingQuality;
    layerCtx.setTransform(ctx.getTransform());
    return layerCtx;
}

async function drawMaskLayer(maskCtx, elementRect, rootRect, style, layer) {
    const originRect = getOriginRect(elementRect, style, layer.origin);
    const img = await loadLayerImage(maskCtx, layer, originRect);
    const source = layer.mode === 'luminance' ? luminanceToAlpha(img) : img;
    const { x, y, width, height } = placeImageLayer(img, originRect, rootRect, layer);
    maskCtx.drawImage(source, x, y, width, height);
}

async function drawMaskLayers(maskCtx, node, style, rootRect) {
    const elementRect = node.getBoundingClientRect();
    const urls = maskUrls(style);
    const positions = splitCssList(style.maskPosition);
    const sizes = splitCssList(style.maskSize);
    const origins = splitCssList(style.maskOrigin);
    const modes = splitCssList(style.maskMode);

    for (let i = urls.length - 1; i >= 0; i--) {
        if (!urls[i]) continue;
        await drawMaskLayer(maskCtx, elementRect, rootRect, style, {
            url: urls[i],
            position: getLayerValue(positions, i, '0% 0%'),
            size: getLayerValue(sizes, i, 'auto'),
            origin: getLayerValue(origins, i, 'border-box'),
            mode: getLayerValue(modes, i, 'match-source')
        });
    }
}

function drawUntransformed(ctx, canvas) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
}

export async function paintMasked(ctx, node, style, rootRect, paint) {
    const layerCtx = createLayer(ctx);
    await paint(layerCtx);

    const maskCtx = createLayer(ctx);
    await drawMaskLayers(maskCtx, node, style, rootRect);
    layerCtx.globalCompositeOperation = 'destination-in';
    drawUntransformed(layerCtx, maskCtx.canvas);

    drawUntransformed(ctx, layerCtx.canvas);
}
