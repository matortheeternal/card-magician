const SINGLE_SIZE = 160;
const HYBRID_SIZE = 200;
const HYBRID_GLYPH_SIZE = 88;
const HYBRID_GLYPH_INSET = 20;
const TALL_FACE_OFFSET = 5;
const TALL_SHADOW_OFFSET = 18;

const layouts = {
    flat: {
        width: diameter => diameter,
        height: diameter => diameter,
        faceOffset: 0,
        shadow: () => ''
    },
    tall: {
        width: diameter => diameter + TALL_FACE_OFFSET,
        height: diameter => diameter + TALL_SHADOW_OFFSET,
        faceOffset: TALL_FACE_OFFSET,
        shadow: diameter => {
            const radius = diameter / 2;
            return `<circle cx="${radius}" cy="${radius + TALL_SHADOW_OFFSET}" `
                + `r="${radius}" fill="#000"/>`;
        }
    }
};

function toDataUrl(svg) {
    return 'data:image/svg+xml;base64,' + btoa(svg);
}

function symbolSvg(diameter, size, face) {
    const layout = layouts[size];
    const width = layout.width(diameter);
    const height = layout.height(diameter);
    return toDataUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" `
        + `viewBox="0 0 ${width} ${height}">${layout.shadow(diameter)}`
        + `<g transform="translate(${layout.faceOffset} 0)">${face}</g></svg>`
    );
}

export function singleSymbolUrl({ color, glyph }, size) {
    const radius = SINGLE_SIZE / 2;
    const face = `<circle cx="${radius}" cy="${radius}" r="${radius}" fill="${color}"/>`
        + glyph.markup({ x: 0, y: 0, size: SINGLE_SIZE });
    return symbolSvg(SINGLE_SIZE, size, face);
}

function glyphBox(inset) {
    return { x: inset, y: inset, size: HYBRID_GLYPH_SIZE };
}

export function hybridSymbolUrl([first, second], size) {
    const end = HYBRID_SIZE;
    const radius = end / 2;
    const lowerInset = end - HYBRID_GLYPH_INSET - HYBRID_GLYPH_SIZE;
    const circle = `<circle cx="${radius}" cy="${radius}" r="${radius}"/>`;
    const face = `<clipPath id="face">${circle}</clipPath><g clip-path="url(#face)">`
        + `<polygon points="0,0 ${end},0 0,${end}" fill="${first.color}"/>`
        + `<polygon points="${end},0 ${end},${end} 0,${end}" fill="${second.color}"/></g>`
        + first.glyph.markup(glyphBox(HYBRID_GLYPH_INSET))
        + second.glyph.markup(glyphBox(lowerInset));
    return symbolSvg(HYBRID_SIZE, size, face);
}
