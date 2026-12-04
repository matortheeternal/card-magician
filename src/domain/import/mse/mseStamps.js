const FLAT_PREFIX = 'flatstamped ';
const FALLBACK_KIND_ID = 'standard';
const FALLBACK_BEHAVIOR_ID = 'raresHolo';

const kindIds = {
    standard: 'standard',
    'universes beyond': 'universes-beyond',
    acorn: 'acorn',
    heart: 'heart',
    alchemy: 'alchemy',
    'alchemy old': 'alchemy-old',
};

const behaviorIds = {
    'Standard, rares holostamped': 'raresHolo',
    'UB, rares holostamped, others flatstamped': 'raresHoloOthersFlat',
    'All holostamped': 'allHolo',
    'All flatstamped': 'allFlat',
    'All unstamped': 'none',
};

export function convertCardStamp(value) {
    if (value === 'none') return 'none';
    const isFlat = value.startsWith(FLAT_PREFIX);
    const name = isFlat ? value.slice(FLAT_PREFIX.length) : value;
    const kindId = kindIds[name] ?? FALLBACK_KIND_ID;
    return activeGame.stamps.stampId(kindId, isFlat ? 'flat' : 'holo');
}

export function convertDefaultStamp(value) {
    return kindIds[value] ?? FALLBACK_KIND_ID;
}

export function convertStampBehavior(value) {
    return behaviorIds[value] ?? FALLBACK_BEHAVIOR_ID;
}
