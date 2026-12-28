export const BRUSH_SIZES = [4, 8, 14, 24, 40, 64, 100];
export const DEFAULT_BRUSH_SIZE = 24;

export function steppedBrushSize(size, direction) {
    const index = BRUSH_SIZES.indexOf(size) + direction;
    return BRUSH_SIZES[Math.min(BRUSH_SIZES.length - 1, Math.max(0, index))];
}
