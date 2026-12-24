const DEVOID_PATTERN = /\bdevoid\b/i;

export default function hasDevoid(card) {
    return DEVOID_PATTERN.test(card.rulesText ?? '');
}
