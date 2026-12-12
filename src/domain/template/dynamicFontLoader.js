const fontCache = new Map();
let fontStyleTag = null;

const METRIC_DESCRIPTORS = [
    ['ascentOverride', 'ascent-override'],
    ['descentOverride', 'descent-override'],
    ['lineGapOverride', 'line-gap-override']
];

function getFontStyleTag() {
    if (fontStyleTag) return fontStyleTag;
    fontStyleTag = document.createElement('style');
    document.head.appendChild(fontStyleTag);
    return fontStyleTag;
}

function buildFontFaceRule(font) {
    const lines = [
        `font-family: "${font.name}";`,
        `src: url("${font.path}") format("${font.format}");`,
        'font-display: swap;'
    ];
    for (const [key, property] of METRIC_DESCRIPTORS) {
        const value = font.descriptors[key];
        if (value === undefined) continue;
        lines.push(`${property}: ${value};`);
    }
    return `@font-face {\n    ${lines.join('\n    ')}\n}`;
}

function updateFontStyle() {
    const style = getFontStyleTag();
    style.textContent = [...fontCache.values()].map(buildFontFaceRule).join('\n');
}

function getFontFormat(fontPath) {
    if (fontPath.endsWith('.woff2')) return 'woff2';
    if (fontPath.endsWith('.woff')) return 'woff';
    return 'truetype';
}

export function loadFont(fontName, fontPath, descriptors = {}) {
    if (fontCache.has(fontName)) return;
    const fontFormat = getFontFormat(fontPath);
    fontCache.set(fontName, {
        name: fontName,
        path: fontPath,
        format: fontFormat,
        descriptors
    });
    updateFontStyle();
}
