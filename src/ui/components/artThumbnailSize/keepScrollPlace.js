const ITEMS = '.art-tile, ol > li';

function findCenterItem(view) {
    const { top, height } = view.getBoundingClientRect();
    const center = top + height / 2;
    return [...view.querySelectorAll(ITEMS)]
        .find(item => item.getBoundingClientRect().bottom > center);
}

export function keepScrollPlace(view, resize) {
    const item = view?.scrollTop > 0 && findCenterItem(view);
    if (!item) return resize();
    const { top } = item.getBoundingClientRect();
    resize();
    view.scrollTop += item.getBoundingClientRect().top - top;
}
