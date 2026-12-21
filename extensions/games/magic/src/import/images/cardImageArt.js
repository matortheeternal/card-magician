const ART_SLOTS = {
    front: new Set(['artImage', 'top.artImage', 'bottom.artImage']),
    back: new Set(['artImage'])
};

function sideImages(record, side) {
    const art = (record?.art ?? []).filter(entry => {
        return entry.png && ART_SLOTS[side].has(entry.slot);
    });
    return art.map(entry => [`${side}.${entry.slot}`, entry.png]);
}

export function cardImageArt(front, back) {
    const images = [...sideImages(front, 'front'), ...sideImages(back, 'back')];
    return images.length ? Object.fromEntries(images) : null;
}
