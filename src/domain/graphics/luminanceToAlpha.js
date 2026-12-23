const RED_WEIGHT = 0.2125;
const GREEN_WEIGHT = 0.7154;
const BLUE_WEIGHT = 0.0721;

export function luminanceToAlpha(
    image, width = image.naturalWidth, height = image.naturalHeight
) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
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
