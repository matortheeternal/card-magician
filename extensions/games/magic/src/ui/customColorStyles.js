const sheet = new CSSStyleSheet();
const NEUTRAL = 'var(--ltc-color-neutral-0)';
const ROW_SHADE = 'var(--ltc-color-neutral-900)';
const TEXT_SHADE = 'var(--ltc-color-neutral-1000)';

function toneRule({ tone, chartColor }) {
    return `cm-list-view tr[data-tone="${CSS.escape(tone)}"] {
        --card-row-tone: color-mix(in oklab, ${chartColor}, ${ROW_SHADE} 35%);
    }`;
}

function tagStyleRule({ tagStyle, chartColor }) {
    return `[data-tag-style="${CSS.escape(tagStyle)}"] {
        --tag-background: color-mix(in oklab, ${chartColor} 15%, ${NEUTRAL});
        --tag-border: ${chartColor};
        --tag-foreground: color-mix(in oklab, ${chartColor}, ${TEXT_SHADE} 45%);
    }`;
}

function adoptSheet() {
    if (document.adoptedStyleSheets.includes(sheet)) return;
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

export function updateCustomColorStyles(customColors) {
    adoptSheet();
    const rules = customColors.flatMap(color => [toneRule(color), tagStyleRule(color)]);
    sheet.replaceSync(rules.join('\n'));
}
