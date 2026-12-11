const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
const CORNERS = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'];

function readSide(style, side) {
    return {
        width: parseFloat(style[`border${side}Width`]) || 0,
        color: style[`border${side}Color`],
        lineStyle: style[`border${side}Style`]
    };
}

function isVisibleSide({ width, lineStyle }) {
    return width > 0 && lineStyle !== 'none' && lineStyle !== 'hidden';
}

function readRadii(style) {
    return CORNERS.map(corner => parseFloat(style[`border${corner}Radius`]) || 0);
}

function innerRadii(radii, [top, right, bottom, left]) {
    const insets = [[left, top], [right, top], [right, bottom], [left, bottom]];
    return radii.map((radius, i) => ({
        x: Math.max(0, radius - insets[i][0]),
        y: Math.max(0, radius - insets[i][1])
    }));
}

function borderBox(element, rootRect) {
    const rect = element.getBoundingClientRect();
    const x = rect.left - rootRect.left;
    const y = rect.top - rootRect.top;
    return { x, y, right: x + rect.width, bottom: y + rect.height };
}

function paddingBox(box, [top, right, bottom, left]) {
    return {
        x: box.x + left, y: box.y + top,
        right: box.right - right, bottom: box.bottom - bottom
    };
}

function sideQuads(outer, inner) {
    const outerCorners = [
        [outer.x, outer.y], [outer.right, outer.y],
        [outer.right, outer.bottom], [outer.x, outer.bottom]
    ];
    const innerCorners = [
        [inner.x, inner.y], [inner.right, inner.y],
        [inner.right, inner.bottom], [inner.x, inner.bottom]
    ];
    const quads = [];
    for (let i = 0; i < SIDES.length; i++) {
        const next = (i + 1) % SIDES.length;
        quads.push([
            outerCorners[i], outerCorners[next], innerCorners[next], innerCorners[i]
        ]);
    }
    return quads;
}

function clipToBorderArea(ctx, outer, inner, radii, widths) {
    ctx.beginPath();
    ctx.roundRect(outer.x, outer.y, outer.right - outer.x, outer.bottom - outer.y, radii);
    ctx.roundRect(
        inner.x, inner.y, inner.right - inner.x, inner.bottom - inner.y,
        innerRadii(radii, widths)
    );
    ctx.clip('evenodd');
}

function fillQuad(ctx, quad, color) {
    ctx.beginPath();
    ctx.moveTo(...quad[0]);
    for (const point of quad.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
}

export function drawBorder(ctx, element, style, rootRect) {
    if (style.borderImageSource && style.borderImageSource !== 'none') return;
    const sides = SIDES.map(side => readSide(style, side));
    if (!sides.some(isVisibleSide)) return;
    const widths = sides.map(side => side.width);
    const outer = borderBox(element, rootRect);
    const inner = paddingBox(outer, widths);
    const quads = sideQuads(outer, inner);
    ctx.save();
    clipToBorderArea(ctx, outer, inner, readRadii(style), widths);
    for (let i = 0; i < sides.length; i++) {
        if (!isVisibleSide(sides[i])) continue;
        fillQuad(ctx, quads[i], sides[i].color);
    }
    ctx.restore();
}
