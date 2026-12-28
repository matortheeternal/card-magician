const MAX_RECENT_SEARCHES = 8;
const IMAGE_REFERENCE = /^(?:img|like):\S+$/i;

export function withRecentSearch(searches, query) {
    if (!query || IMAGE_REFERENCE.test(query)) return searches;
    const others = searches.filter(other => other.toLowerCase() !== query.toLowerCase());
    return [query, ...others].slice(0, MAX_RECENT_SEARCHES);
}
