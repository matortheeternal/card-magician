import { imageToCanvas, newCanvas } from '../../shared/imageUtils.js';
import { blendAlgorithms } from './blendAlgorithms.js';
import Color from './Color.js';
import ImageOp from './ImageOp.js';
import alignedPixels from './alignedPixels.js';

function blendImageData(baseData, topData, mode) {
    const func = blendAlgorithms[mode];
    if (!func) throw new Error(`Blend mode not supported: ${mode}`);

    const out = new ImageData(baseData.width, baseData.height);
    const a = baseData.data;
    const b = topData.data;
    const o = out.data;

    for (let i = 0; i < a.length; i += 4) {
        o[i]   = func(a[i],   b[i]);
        o[i+1] = func(a[i+1], b[i+1]);
        o[i+2] = func(a[i+2], b[i+2]);
        o[i+3] = Math.min(a[i+3], b[i+3]);
    }

    return out;
}

export function combineBlend(imgA, imgB, mode) {
    const { width, height } = imgA;
    if (imgB.width !== width || imgB.height !== height)
        throw new Error('Images must have the same size');

    const { canvas, ctx } = newCanvas(width, height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(imgA, 0, 0);

    const base = ctx.getImageData(0, 0, width, height);
    const { imageData: top } = imageToCanvas(imgB);

    const blended = blendImageData(base, top, mode);
    ctx.putImageData(blended, 0, 0);
    return canvas;
}

export function linearBlend(img1, img2, x1, y1, x2, y2) {
    if (img1.width !== img2.width || img1.height !== img2.height)
        throw new Error('Images must have the same size');

    const { width, height } = img1;
    const { canvas, ctx } = newCanvas(width, height);

    ctx.drawImage(img1, 0, 0);
    ctx.save();

    const gradient = ctx.createLinearGradient(
        x1 * width, y1 * height,
        x2 * width, y2 * height
    );
    gradient.addColorStop(0, 'rgba(0,0,0,1)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.drawImage(img2, 0, 0);
    ctx.restore();

    return canvas;
}

export function maskBlend(img1, img2, mask) {
    const { canvas, ctx, imageData } = imageToCanvas(img1);
    const d = imageData.data;

    const d2 = alignedPixels(img1, img2);
    const m = alignedPixels(img1, mask);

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

function luminance(data, i) {
    return (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
}

function meanLuminance(data) {
    let total = 0;
    let weight = 0;
    for (let i = 0; i < data.length; i += 4) {
        total += luminance(data, i) * data[i + 3];
        weight += data[i + 3];
    }
    return weight ? total / weight : 0.5;
}

function tone(channel, shade) {
    if (shade < 0.5) return channel * 2 * shade;
    return channel + (255 - channel) * (2 * shade - 1);
}

export function colorize(sourceImg, hexColor) {
    const color = Color.fromHex(hexColor);
    const { canvas, ctx, imageData } = imageToCanvas(sourceImg);
    const data = imageData.data;
    const offset = 0.5 - meanLuminance(data);

    for (let i = 0; i < data.length; i += 4) {
        const shade = Math.min(1, Math.max(0, luminance(data, i) + offset));
        data[i] = tone(color.r, shade);
        data[i + 1] = tone(color.g, shade);
        data[i + 2] = tone(color.b, shade);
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
export const maskImageOp = ImageOp.register(maskImage, 2);
export const maskColorOp = ImageOp.register(maskColor, 1);
export const makeTransparentOp = ImageOp.register(makeTransparent, 1);
export const colorizeOp = ImageOp.register(colorize, 1);
