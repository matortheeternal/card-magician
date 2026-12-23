const L = localize('art-tag-groups');

export function artTagGroupLabel(id) {
    const labels = {
        colors: L`Colors`,
        types: L`Types`,
        rarities: L`Rarities`,
        other: L`Other`
    };
    return labels[id];
}
