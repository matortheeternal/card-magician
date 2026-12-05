const MARK_OFFSET = 1;
const MARK_LENGTH = 5;

function verticalMarks(layout) {
    const top = layout.top - layout.bleed - MARK_OFFSET;
    const bottom = layout.bottom + layout.bleed + MARK_OFFSET;
    return layout.cutsX.flatMap(x => [
        { from: { x, y: top - MARK_LENGTH }, to: { x, y: top } },
        { from: { x, y: bottom }, to: { x, y: bottom + MARK_LENGTH } }
    ]);
}

function horizontalMarks(layout) {
    const left = layout.left - layout.bleed - MARK_OFFSET;
    const right = layout.right + layout.bleed + MARK_OFFSET;
    return layout.cutsY.flatMap(y => [
        { from: { x: left - MARK_LENGTH, y }, to: { x: left, y } },
        { from: { x: right, y }, to: { x: right + MARK_LENGTH, y } }
    ]);
}

export function cropMarks(layout) {
    return [...verticalMarks(layout), ...horizontalMarks(layout)];
}
