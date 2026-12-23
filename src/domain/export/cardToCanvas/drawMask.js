import { loadImage } from '../../../shared/imageUtils.js';
import {
    extractImageUrl, getLayerValue, getOriginRect, placeImageLayer, splitCssList
} from './imageLayers.js';

const RED_WEIGHT = 0.2125;
const GREEN_WEIGHT = 0.7154;
const BLUE_WEIGHT = 0.0721;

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

function luminanceToAlpha(img) {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        const luminance = data[i] * RED_WEIGHT
            + data[i + 1] * GREEN_WEIGHT
            + data[i + 2] * BLUE_WEIGHT;
        data[i + 3] = luminance * data[i + 3] / 255;
    }
    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

async function drawMaskLayer(maskCtx, elementRect, rootRect, style, layer) {
    const img = await loadImage(layer.url);
    const source = layer.mode === 'luminance' ? luminanceToAlpha(img) : img;
    const originRect = getOriginRect(elementRect, style, layer.origin);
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
