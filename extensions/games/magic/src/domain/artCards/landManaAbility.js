const ALL_COLORS_COUNT = 5;

const MANA_PHRASES = [
    { matches: pips => pips.length === 0, phrase: () => '{C}' },
    {
        matches: pips => pips.length === ALL_COLORS_COUNT,
        phrase: () => 'one mana of any color'
    },
    { matches: pips => pips.length <= 2, phrase: pips => pips.join(' or ') },
    {
        matches: () => true,
        phrase: pips => `${pips.slice(0, -1).join(', ')}, or ${pips.at(-1)}`
    }
];

export function landManaAbility(colorSymbols) {
    const pips = colorSymbols.map(symbol => `{${symbol}}`);
    const { phrase } = MANA_PHRASES.find(entry => entry.matches(pips));
    return `{T}: Add ${phrase(pips)}.`;
}
