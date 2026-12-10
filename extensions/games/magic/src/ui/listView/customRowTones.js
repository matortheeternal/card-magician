const sheet = new CSSStyleSheet();

export function customColorTone(colorKey) {
    return `custom-${colorKey}`;
}

function toneRule({ id, color }) {
    const tone = CSS.escape(customColorTone(id.toLowerCase()));
    return `cm-list-view tr[data-tone="${tone}"] {
        --card-row-tone: color-mix(in oklab, ${color}, var(--sl-color-neutral-900) 35%);
    }`;
}

function adoptSheet() {
    if (document.adoptedStyleSheets.includes(sheet)) return;
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

export function updateCustomRowTones(customColors) {
    adoptSheet();
    sheet.replaceSync(customColors.map(toneRule).join('\n'));
}
