const BEFORE = {
    span: (length, bleed, thickness) => ({
        source: 0,
        sourceSize: thickness,
        origin: bleed,
        direction: -1,
        targetSize: bleed
    })
};

const ALONG = {
    span: (length, bleed) => ({
        source: 0,
        sourceSize: length,
        origin: bleed,
        direction: 1,
        targetSize: length
    })
};

const AFTER = {
    span: (length, bleed, thickness) => ({
        source: length - thickness,
        sourceSize: thickness,
        origin: length + bleed * 2,
        direction: -1,
        targetSize: bleed
    })
};

export const bleedRegions = [
    { x: BEFORE, y: BEFORE },
    { x: ALONG, y: BEFORE },
    { x: AFTER, y: BEFORE },
    { x: BEFORE, y: ALONG },
    { x: AFTER, y: ALONG },
    { x: BEFORE, y: AFTER },
    { x: ALONG, y: AFTER },
    { x: AFTER, y: AFTER }
];
