const RING_PRIORITY = 'rbwug';
const LINE_PRIORITY = 'rgubw';

function byPriority(colors, priority) {
    return [...colors].sort((a, b) => priority.indexOf(a) - priority.indexOf(b));
}

export function ringOrder(colors) {
    return byPriority(colors, RING_PRIORITY);
}

export function matchesLines(colors) {
    return ringOrder(colors)[0] === byPriority(colors, LINE_PRIORITY)[0];
}
