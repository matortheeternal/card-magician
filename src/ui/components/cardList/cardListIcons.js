const CARDS_SHAPES = (
    '<rect x="2.6" y="1" width="10.8" height="14" rx="1.3"'
    + ' fill="none" stroke="currentColor" stroke-width="1.3"/>'
    + '<line x1="4.4" y1="3.1" x2="7.8" y2="3.1"'
    + ' stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/>'
    + '<circle cx="9.8" cy="3.1" r="0.72" fill="currentColor"/>'
    + '<circle cx="11.5" cy="3.1" r="0.72" fill="currentColor"/>'
    + '<rect x="4.3" y="4.7" width="7.4" height="3.6" rx="0.5"'
    + ' fill="none" stroke="currentColor" stroke-width="1"/>'
    + '<rect x="4.3" y="9.5" width="7.4" height="3.8" rx="0.5"'
    + ' fill="none" stroke="currentColor" stroke-width="1"/>'
);

const SKELETON_SHAPES = (
    '<line x1="12.2" y1="3.8" x2="9.7" y2="6.3"'
    + ' stroke="currentColor" stroke-width="2.2" stroke-linecap="butt"/>'
    + '<line x1="6.3" y1="9.7" x2="3.8" y2="12.2"'
    + ' stroke="currentColor" stroke-width="2.2" stroke-linecap="butt"/>'
    + '<circle cx="11.6" cy="2.6" r="1.45" fill="currentColor"/>'
    + '<circle cx="13.4" cy="4.4" r="1.45" fill="currentColor"/>'
    + '<circle cx="2.6" cy="11.6" r="1.45" fill="currentColor"/>'
    + '<circle cx="4.4" cy="13.4" r="1.45" fill="currentColor"/>'
    + '<line x1="3.8" y1="3.8" x2="12.2" y2="12.2"'
    + ' stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
    + '<circle cx="2.6" cy="4.4" r="1.45" fill="currentColor"/>'
    + '<circle cx="4.4" cy="2.6" r="1.45" fill="currentColor"/>'
    + '<circle cx="11.6" cy="13.4" r="1.45" fill="currentColor"/>'
    + '<circle cx="13.4" cy="11.6" r="1.45" fill="currentColor"/>'
);

function wrapSvg(content) {
    return (
        '<svg class="mode-icon" viewBox="0 0 16 16" aria-hidden="true">'
        + content
        + '</svg>'
    );
}

export const MODE_ICONS = {
    cards: wrapSvg(CARDS_SHAPES),
    skeleton: wrapSvg(SKELETON_SHAPES),
    combined: wrapSvg(
        '<defs>'
        + '<clipPath id="cm-mode-clip-ul">'
        + '<polygon points="0,0 15.2,0 0,15.2"/>'
        + '</clipPath>'
        + '<clipPath id="cm-mode-clip-lr">'
        + '<polygon points="16,0.8 16,16 0.8,16"/>'
        + '</clipPath>'
        + '</defs>'
        + `<g clip-path="url(#cm-mode-clip-ul)">${SKELETON_SHAPES}</g>`
        + `<g clip-path="url(#cm-mode-clip-lr)">${CARDS_SHAPES}</g>`
        + '<line x1="1.2" y1="14.8" x2="14.8" y2="1.2"'
        + ' stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>'
    )
};
