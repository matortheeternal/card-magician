import { imageToCanvas, newCanvas } from '../../shared/imageUtils.js';

function resample(target, width, height) {
    const { ctx } = newCanvas(width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(target, 0, 0, width, height);
    return ctx.getImageData(0, 0, width, height).data;
}

export default function alignedPixels(source, target) {
    const sameSize = target.width === source.width
        && target.height === source.height;
    return sameSize
        ? imageToCanvas(target).imageData.data
        : resample(target, source.width, source.height);
}
