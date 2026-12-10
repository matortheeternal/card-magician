const EMPTY_DATA_URL = 'data:,';

export async function encodeCanvas(canvas, type = 'image/png', quality) {
    const dataUrl = canvas.toDataURL(type, quality);
    if (dataUrl === EMPTY_DATA_URL) return null;
    const response = await fetch(dataUrl);
    return response.blob();
}
