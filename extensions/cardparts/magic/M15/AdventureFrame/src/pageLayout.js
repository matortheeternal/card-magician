const TAB_STYLES = ['name_and_type', 'name', 'blank'];
const OMEN_PATTERN = /\bomen\b/i;

const PAGE_LAYOUTS = {
    adventure: { pageStyle: 'name_and_type', isReversed: false },
    omen: { pageStyle: 'name_and_type_omen', isReversed: false },
    prepared: { pageStyle: 'prepared', isReversed: true },
};

function customLayout(card) {
    return {
        pageStyle: card.pageStyle || 'name_and_type',
        isReversed: Boolean(card.reversePages)
    };
}

export function computePageLayout(card) {
    if (OMEN_PATTERN.test(card.adventure?.subType ?? '')) return 'omen';
    return card.isPrepared?.() ? 'prepared' : 'adventure';
}

export function resolvePageLayout(card) {
    return PAGE_LAYOUTS[card.pageLayout] ?? customLayout(card);
}

export function pageTabs(card) {
    const { pageStyle } = resolvePageLayout(card);
    return TAB_STYLES.find(tabs => pageStyle.startsWith(tabs)) ?? 'name_and_type';
}
