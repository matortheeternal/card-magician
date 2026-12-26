const CANONICAL_ORDERS = {
    uw: 'wu',
    bu: 'ub',
    br: 'br',
    gr: 'rg',
    gw: 'gw',
    bw: 'wb',
    ru: 'ur',
    bg: 'bg',
    rw: 'rw',
    gu: 'gu',
    // Shards
    buw: 'wub',
    bru: 'ubr',
    bgr: 'brg',
    grw: 'rgw',
    guw: 'gwu',
    // Wedges (Khans / modern WotC order)
    bgw: 'wbg',
    ruw: 'urw',
    bgu: 'bgu',
    brw: 'rwb',
    gru: 'gur',
    // Four-color (starting after the omitted color)
    bruw: 'wubr',
    bgru: 'ubrg',
    bgrw: 'brgw',
    gruw: 'rgwu',
    bguw: 'gwub',
    // Five-color
    bgruw: 'wubrg',
};

export function orderIndicatorColors(colors) {
    const key = colors.map(color => color.char).sort().join('');
    const order = CANONICAL_ORDERS[key];
    if (!order) return colors;
    const byChar = new Map(colors.map(color => [color.char, color]));
    return [...order].map(char => byChar.get(char));
}
