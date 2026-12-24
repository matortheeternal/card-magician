const TAB_STYLES = ['name_and_type', 'name', 'blank'];

export function pageTabs(card) {
    const style = card.pageStyle || 'name_and_type';
    return TAB_STYLES.find(tabs => style.startsWith(tabs)) ?? 'name_and_type';
}
