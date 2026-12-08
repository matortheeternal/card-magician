const NO_WATERMARK = 'none';

const manaColors = {
    white: 'w',
    blue: 'u',
    black: 'b',
    red: 'r',
    green: 'g',
    colorless: 'c',
};

const guilds = {
    'The Azorius Senate (W/U)': 'wu',
    'House Dimir (U/B)': 'ub',
    'The Cult of Rakdos (B/R)': 'br',
    'The Gruul Clans (R/G)': 'rg',
    'The Selesnya Conclave (G/W)': 'wg',
    'The Orzhov Syndicate (W/B)': 'wb',
    'The Izzet (U/R)': 'ur',
    'The Golgari (B/G)': 'bg',
    'The Boros Legion (R/W)': 'wr',
    'The Simic Combine (G/U)': 'ug',
};

const hybridPairs = {
    'W/U': 'wu',
    'U/B': 'ub',
    'B/R': 'br',
    'R/G': 'rg',
    'G/W': 'wg',
    'W/B': 'wb',
    'U/R': 'ur',
    'B/G': 'bg',
    'R/W': 'wr',
    'G/U': 'ug',
};

const clans = {
    'The Abzan Houses (WBG)': 'abzan',
    'The Jeskai Way (URW)': 'jeskai',
    'The Sultai Brood (BGU)': 'sultai',
    'The Mardu Horde (RWB)': 'mardu',
    'The Temur Frontier (GUR)': 'temur',
};

const broods = {
    'Dromoka\'s Brood (GW)': 'dromoka',
    'Ojutai\'s Brood (WU)': 'ojutai',
    'Silumgar\'s Brood (UB)': 'silumgar',
    'Kolaghan\'s Brood (BR)': 'kolaghan',
    'Atarka\'s Brood (RG)': 'atarka',
};

const families = {
    'Brokers (GWU)': 'brokers',
    'Cabaretti (RGW)': 'cabaretti',
    'Maestros (UBR)': 'maestros',
    'Obscura (WUB)': 'obscura',
    'Riveteers (BRG)': 'riveteers',
};

const otherSymbols = {
    aetherprint: 'aetherprint',
    desparked: 'desparked',
    'chaos symbol': 'chaos',
    'color pie': 'colorpie',
    'story spotlight': 'planeswalker',
    'color spotlight': 'planeswalker',
    'jace consortium': 'jace-consortium',
    phyrexia: 'phyrexia',
    'seekers of carmot': 'seekersofcarmot',
    foretell: 'foretell',
};

const ownNames = names => Object.fromEntries(names.map(name => [name, name]));

const lowerNames = names => Object.fromEntries(
    names.map(name => [name, name.toLowerCase()])
);

const watermarkGroups = [
    { prefix: 'mana symbol ', group: 'mana', names: manaColors },
    { prefix: 'mana symbol old ', group: 'mana', names: manaColors },
    { prefix: 'mana symbol hi res ', group: 'mana', names: manaColors },
    { prefix: 'transparent mana symbol ', group: 'mana', names: manaColors },
    { prefix: 'transparent mana symbol old ', group: 'mana', names: manaColors },
    { prefix: 'transparent mana symbol hi res ', group: 'mana', names: manaColors },
    { prefix: 'guild symbol ', group: 'ravnica', names: guilds },
    { prefix: 'guild symbol originals ', group: 'og-ravnica', names: guilds },
    { prefix: 'guild symbol ancients ', group: 'ancient-ravnica', names: guilds },
    { prefix: 'xander hybrid mana ', group: 'mana-pair', names: hybridPairs },
    { prefix: 'colored xander hybrid mana ', group: 'mana-pair', names: hybridPairs },
    {
        prefix: 'faction symbol ',
        group: 'mirrodin',
        names: ownNames(['mirrodin', 'phyrexia'])
    },
    { prefix: 'clan symbol ', group: 'tarkir', names: clans },
    { prefix: 'brood symbol ', group: 'tarkir', names: broods },
    { prefix: 'family symbol ', group: 'capenna', names: families },
    { prefix: 'other magic symbols ', group: 'other', names: otherSymbols },
    {
        prefix: 'other magic symbols innistrad provinces ',
        group: 'innistrad',
        names: ownNames(['stensia', 'kessig', 'gavony', 'nephalia'])
    },
    {
        prefix: 'other magic symbols theros poleis ',
        group: 'theros',
        names: ownNames(['akros', 'meletis', 'setessa'])
    },
    {
        prefix: 'alara symbols ',
        group: 'alara',
        names: lowerNames(['Bant', 'Esper', 'Grixis', 'Jund', 'Naya'])
    },
    {
        prefix: 'alara symbols colored ',
        group: 'alara',
        names: lowerNames(['Bant', 'Esper', 'Grixis', 'Jund', 'Naya'])
    },
    {
        prefix: 'college symbols ',
        group: 'strixhaven',
        names: lowerNames([
            'Silverquill', 'Prismari', 'Witherbloom', 'Lorehold', 'Quandrix'
        ])
    },
];

function buildWatermarkIds() {
    const ids = new Map();
    for (const { prefix, group, names } of watermarkGroups) {
        for (const [name, id] of Object.entries(names))
            ids.set(prefix + name, `${group}/${id}`);
    }
    return ids;
}

const watermarkIds = buildWatermarkIds();

export function convertWatermark(value) {
    if (value === NO_WATERMARK) return null;
    return watermarkIds.get(value);
}
