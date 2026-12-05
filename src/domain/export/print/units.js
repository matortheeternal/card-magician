export const MILLIMETRES_PER_INCH = 25.4;
const POINTS_PER_INCH = 72;

export function millimetresToPoints(millimetres) {
    return millimetres / MILLIMETRES_PER_INCH * POINTS_PER_INCH;
}
