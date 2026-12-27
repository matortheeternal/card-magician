const L = localize('card-images-exporter');
const MILLIMETRES_PER_INCH = 25.4;
const DPI_STEP = 10;
const PRINT_BLEED_MILLIMETRES = 3;

export function scaledCardSize(scale) {
    const { width, height } = activeGame.cardSize;
    return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export function scaledBleed(bleed, scale) {
    return Math.round(bleed * scale) || 0;
}

function dpiAtScale1() {
    const { cardSize, printSize } = activeGame;
    return cardSize.width / (printSize.width / MILLIMETRES_PER_INCH);
}

export function dpiAtScale(scale) {
    return Math.round(dpiAtScale1() * scale / DPI_STEP) * DPI_STEP;
}

export function printBleed() {
    return Math.round(PRINT_BLEED_MILLIMETRES * dpiAtScale1() / MILLIMETRES_PER_INCH);
}

function resolutionOption(scale, bleed) {
    const { width, height } = scaledCardSize(scale);
    const margin = 2 * scaledBleed(bleed, scale);
    const size = `${width + margin} × ${height + margin}`;
    return { id: scale, name: L`${dpiAtScale(scale)} DPI (${size} px)` };
}

export function resolutionOptions(scales, bleed = 0) {
    return scales.map(scale => resolutionOption(scale, bleed));
}
