const report = createReporter({ unit: 'packRates' });

function positiveNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : 0;
}

function matchPool(entry, cards, filter) {
    try {
        return filter(cards, entry.expression);
    } catch (error) {
        report('matchPool', error, [entry.expression]);
        return [];
    }
}

function matchSlot(slot, cards, filter) {
    return (slot.pool ?? []).map(entry => ({
        slot, entry,
        weight: positiveNumber(entry.weight),
        matches: matchPool(entry, cards, filter)
    }));
}

function poolTotal(pools) {
    return pools.reduce((total, pool) => total + pool.weight * pool.matches.length, 0);
}

function addPoolRates(rates, pool, rate) {
    for (const card of pool.matches) rates.set(card, (rates.get(card) ?? 0) + rate);
}

function addSlotRates(rates, slot, pools) {
    const total = poolTotal(pools);
    if (!total) return;
    const count = positiveNumber(slot.count);
    for (const pool of pools) addPoolRates(rates, pool, count * pool.weight / total);
}

export function packRates(slots, cards, filter) {
    const rates = new Map();
    const pools = [];
    for (const slot of slots) {
        const slotPools = matchSlot(slot, cards, filter);
        addSlotRates(rates, slot, slotPools);
        pools.push(...slotPools);
    }
    const emptyPools = pools.filter(pool => !pool.matches.length)
        .map(({ slot, entry }) => ({ slot, entry }));
    return { rates, emptyPools };
}
