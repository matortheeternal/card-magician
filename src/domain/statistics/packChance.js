function addRecordDraws(slots, record) {
    for (const draw of record.packDraws ?? []) {
        const slot = slots.get(draw.slot) ?? { count: draw.count, chance: 0 };
        slot.chance += draw.chance;
        slots.set(draw.slot, slot);
    }
}

function slotChances(records) {
    const slots = new Map();
    for (const record of records) addRecordDraws(slots, record);
    return slots.values();
}

export function chanceOfAny(records) {
    let chanceOfNone = 1;
    for (const { count, chance } of slotChances(records))
        chanceOfNone *= (1 - Math.min(1, chance)) ** count;
    return 1 - chanceOfNone;
}
