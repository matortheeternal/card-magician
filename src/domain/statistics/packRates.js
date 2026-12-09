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

function addPoolDraws(draws, pool, draw) {
    for (const card of pool.matches) {
        const cardDraws = draws.get(card) ?? [];
        cardDraws.push(draw);
        draws.set(card, cardDraws);
    }
}

function addSlotDraws(draws, slot, pools) {
    const total = poolTotal(pools);
    if (!total) return;
    const count = positiveNumber(slot.count);
    for (const pool of pools)
        addPoolDraws(draws, pool, { slot, count, chance: pool.weight / total });
}

function drawRate(cardDraws) {
    return cardDraws.reduce((rate, draw) => rate + draw.count * draw.chance, 0);
}

function cardRates(draws) {
    return new Map([...draws].map(([card, cardDraws]) => [card, drawRate(cardDraws)]));
}

export function packRates(slots, cards, filter) {
    const draws = new Map();
    const pools = [];
    for (const slot of slots) {
        const slotPools = matchSlot(slot, cards, filter);
        addSlotDraws(draws, slot, slotPools);
        pools.push(...slotPools);
    }
    const emptyPools = pools.filter(pool => !pool.matches.length)
        .map(({ slot, entry }) => ({ slot, entry }));
    return { rates: cardRates(draws), draws, emptyPools };
}
