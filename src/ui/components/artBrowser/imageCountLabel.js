const L = localize('art-browser');

export function imageCountLabel(count) {
    return count === 1 ? L`1 image` : L`${count} images`;
}
