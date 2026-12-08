export const CARD_ZOOM_RANGE = Object.freeze({ min: 50, max: 300 });

const zoomOption = percent => ({ id: String(percent), name: `${percent}%` });

export const layoutOptions = {
    uiZoom: [80, 90, 100, 110, 125, 150, 175, 200].map(zoomOption)
};

export const layoutDefaults = Object.freeze({
    uiZoom: '100', cardZoom: null
});

function normalizeOption(key, value) {
    const valid = layoutOptions[key].some(option => option.id === value);
    return valid ? value : layoutDefaults[key];
}

export function normalizeCardZoom(value) {
    const zoom = Number(value);
    if (value === null || value === '' || !Number.isFinite(zoom)) return null;
    const clamped = Math.min(CARD_ZOOM_RANGE.max, Math.max(CARD_ZOOM_RANGE.min, zoom));
    return Math.round(clamped);
}

export function normalizeLayout(stored) {
    return {
        uiZoom: normalizeOption('uiZoom', stored?.uiZoom),
        cardZoom: normalizeCardZoom(stored?.cardZoom)
    };
}
