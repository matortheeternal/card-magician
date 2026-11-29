export function inspectionFace(card, face) {
    if (face === card.front) return { side: 'front' };
    if (face === card.back) return { side: 'back' };
    for (const side of ['front', 'back']) {
        const entry = Object.entries(card[side] ?? {})
            .find(([, model]) => model === face);
        if (entry) return { side, subcard: entry[0] };
    }
    return { side: 'front' };
}
