import { keywordTagFamilies, tierStyle } from './oracleTagStyles.js';

function addKeywordStyles(styles, { name, tiers, disabled }, styleOf) {
    if (disabled || !name) return;
    const style = tierStyle(tiers, styleOf);
    for (const family of keywordTagFamilies) styles.set(family.tagFor(name), style);
}

export function projectKeywordTagStyles(keywords = [], styleOf) {
    const styles = new Map();
    for (const keyword of keywords) addKeywordStyles(styles, keyword, styleOf);
    return styles;
}
