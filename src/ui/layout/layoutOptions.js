const zoomOption = percent => ({ id: String(percent), name: `${percent}%` });

export const layoutOptions = {
    uiZoom: [80, 90, 100, 110, 125, 150, 175, 200].map(zoomOption)
};

export const layoutDefaults = Object.freeze({
    uiZoom: '100'
});

function normalizeOption(key, value) {
    const valid = layoutOptions[key].some(option => option.id === value);
    return valid ? value : layoutDefaults[key];
}

export function normalizeLayout(stored) {
    return {
        uiZoom: normalizeOption('uiZoom', stored?.uiZoom)
    };
}
