import { imageToCanvas, newCanvas } from '../../shared/imageUtils.js';
import { blendAlgorithms } from './blendAlgorithms.js';
import Color from './Color.js';
import ImageOp from './ImageOp.js';
import alignedPixels from './alignedPixels.js';

function maxDimensions(imgA, imgB) {
    return {
        width: Math.max(imgA.width, imgB.width),
        height: Math.max(imgA.height, imgB.height)
    };
}

function drawAligned(ctx, img, width, height) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);
}

function blendImageData(baseData, topPixels, mode) {
    const func = blendAlgorithms[mode];
    if (!func) throw new Error(`Blend mode not supported: ${mode}`);

    const out = new ImageData(baseData.width, baseData.height);
    const a = baseData.data;
    const o = out.data;

    for (let i = 0; i < a.length; i += 4) {
        o[i]   = func(a[i],   topPixels[i]);
        o[i+1] = func(a[i+1], topPixels[i+1]);
        o[i+2] = func(a[i+2], topPixels[i+2]);
        o[i+3] = Math.min(a[i+3], topPixels[i+3]);
    }

    return out;
}

export function combineBlend(imgA, imgB, mode) {
    const { width, height } = maxDimensions(imgA, imgB);
    const { canvas, ctx } = newCanvas(width, height);
    ctx.globalCompositeOperation = 'source-over';
    drawAligned(ctx, imgA, width, height);

    const base = ctx.getImageData(0, 0, width, height);
    const top = alignedPixels(canvas, imgB);

    const blended = blendImageData(base, top, mode);
    ctx.putImageData(blended, 0, 0);
    return canvas;
}

function fadeImage(img, width, height, x1, y1, x2, y2) {
    const { canvas, ctx } = newCanvas(width, height);
    drawAligned(ctx, img, width, height);

    const gradient = ctx.createLinearGradient(
        x1 * width, y1 * height,
        x2 * width, y2 * height
    );
    gradient.addColorStop(0, 'rgba(0,0,0,1)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    return { canvas, ctx };
}

export function linearBlend(img1, img2, x1, y1, x2, y2) {
    const { width, height } = maxDimensions(img1, img2);
    const first = fadeImage(img1, width, height, x1, y1, x2, y2);
    const second = fadeImage(img2, width, height, x2, y2, x1, y1);

    first.ctx.globalCompositeOperation = 'lighter';
    first.ctx.drawImage(second.canvas, 0, 0);
    return first.canvas;
}

export function maskBlend(img1, img2, mask) {
    const { width, height } = maxDimensions(img1, img2);
    const { canvas, ctx } = newCanvas(width, height);
    drawAligned(ctx, img1, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
    const d = imageData.data;

    const d2 = alignedPixels(canvas, img2);
    const m = alignedPixels(canvas, mask);

    for (let i = 0; i < d.length; i += 4) {
        const weight = m[i];
        const inv = 255 - weight;

        d[i]     = (d[i]     * weight + d2[i]     * inv) / 255;
        d[i + 1] = (d[i + 1] * weight + d2[i + 1] * inv) / 255;
        d[i + 2] = (d[i + 2] * weight + d2[i + 2] * inv) / 255;
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

// Like maskBlend with a solid color as the second image: the color shows where
// the mask is dark. The result keeps the image's size and transparency.
export function maskBlendColor(img, mask, hexColor) {
    const color = Color.fromHex(hexColor);
    const { canvas, ctx, imageData } = imageToCanvas(img);
    const d = imageData.data;
    const m = alignedPixels(img, mask);

    for (let i = 0; i < d.length; i += 4) {
        const weight = m[i];
        const inv = 255 - weight;

        d[i]     = (d[i]     * weight + color.r * inv) / 255;
        d[i + 1] = (d[i + 1] * weight + color.g * inv) / 255;
        d[i + 2] = (d[i + 2] * weight + color.b * inv) / 255;
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

export function maskImage(sourceImg, maskImg) {
    const { canvas, ctx, imageData } = imageToCanvas(sourceImg);
    const data = imageData.data;
    const mask = alignedPixels(sourceImg, maskImg);

    for (let i = 0; i < data.length; i += 4)
        data[i + 3] = Math.round(data[i + 3] * mask[i] / 255);

    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

export function maskColor(maskImg, hexColor) {
    const color = Color.fromHex(hexColor);
    const { width, height } = maskImg;
    const { canvas, ctx } = newCanvas(width, height);
    const { imageData: maskImageData } = imageToCanvas(maskImg);
    const maskData = maskImageData.data;

    const imageData = ctx.createImageData(width, height);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        data[i] = color.r;
        data[i + 1] = color.g;
        data[i + 2] = color.b;
        data[i + 3] = Math.round(color.a * (maskData[i] / 255));
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

const VARIATION_LEVELS = 256;
const VARIATION_PERCENTILE = 0.99;

function luminance(data, i) {
    return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
}

function channelDeviation(pixels, i) {
    let sum = 0;
    let sumOfSquares = 0;
    for (const data of pixels) {
        sum += data[i];
        sumOfSquares += data[i] * data[i];
    }
    const mean = sum / pixels.length;
    return Math.sqrt(Math.max(0, sumOfSquares / pixels.length - mean * mean));
}

function pixelVariation(pixels, i) {
    const total = channelDeviation(pixels, i)
        + channelDeviation(pixels, i + 1)
        + channelDeviation(pixels, i + 2);
    return Math.min(VARIATION_LEVELS - 1, Math.round(total / 3 * 2));
}

function percentileLevel(levels, percentile) {
    const counts = new Array(VARIATION_LEVELS).fill(0);
    for (const level of levels) counts[level]++;
    let remaining = levels.length * percentile;
    for (let level = 0; level < VARIATION_LEVELS; level++) {
        remaining -= counts[level];
        if (remaining <= 0) return level;
    }
    return VARIATION_LEVELS - 1;
}

export function colorVariationMask(...args) {
    const minimum = args.pop();
    const [first] = args;
    const pixels = args.map(image => alignedPixels(first, image));
    const levels = new Uint8Array(pixels[0].length / 4);
    for (let i = 0; i < levels.length; i++) levels[i] = pixelVariation(pixels, i * 4);
    const peak = percentileLevel(levels, VARIATION_PERCENTILE) || 1;

    const { canvas, ctx } = newCanvas(first.width, first.height);
    const imageData = ctx.createImageData(first.width, first.height);
    const data = imageData.data;
    for (let i = 0; i < levels.length; i++) {
        const strength = Math.min(1, levels[i] / peak);
        const value = 255 * (minimum + (1 - minimum) * strength);
        data.fill(value, i * 4, i * 4 + 3);
        data[i * 4 + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

export function colorize(sourceImg, maskImg, hexColor) {
    const color = Color.fromHex(hexColor);
    const { canvas, ctx, imageData } = imageToCanvas(sourceImg);
    const data = imageData.data;
    const mask = alignedPixels(sourceImg, maskImg);

    for (let i = 0; i < data.length; i += 4) {
        const strength = mask[i] / 255;
        const shade = luminance(data, i) / 255;
        data[i] += (shade * color.r - data[i]) * strength;
        data[i + 1] += (shade * color.g - data[i + 1]) * strength;
        data[i + 2] += (shade * color.b - data[i + 2]) * strength;
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

export function makeTransparent(image, opacityValue) {
    const { width, height } = image;
    const { canvas, ctx } = newCanvas(width, height);
    ctx.globalAlpha = opacityValue;
    ctx.drawImage(image, 0, 0);
    return canvas;
}

export const combineBlendOp = ImageOp.register(combineBlend, 2);
export const linearBlendOp = ImageOp.register(linearBlend, 2);
export const maskBlendOp = ImageOp.register(maskBlend, 3);
export const maskBlendColorOp = ImageOp.register(maskBlendColor, 2);
export const maskImageOp = ImageOp.register(maskImage, 2);
export const maskColorOp = ImageOp.register(maskColor, 1);
export const makeTransparentOp = ImageOp.register(makeTransparent, 1);
export const colorizeOp = ImageOp.register(colorize, 2);
export const colorVariationMaskOp = ImageOp.register(colorVariationMask, 5);
