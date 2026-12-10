import { colorCombinationLabel } from './colorCombinationLabels.js';
import { CARD_TYPES } from './cardRecord.js';
import { colorCategory } from './colorCategories.js';
import { localizeStatisticsText } from './localization.js';

const L = localize('game-magic-statistics');
const UNCLASSIFIED = 'unclassified';
const OVERVIEW_TYPE_GROUPS = new Map([
    ['Planeswalker', 'Other'],
    ['Battle', 'Other'],
    ['Kindred', 'Other']
]);
const OVERVIEW_TYPES = CARD_TYPES.filter(id => (
    !['Planeswalker', 'Battle', 'Kindred', 'Land'].includes(id)
));

function colorCombinationCategory(id, colors) {
    if (id === UNCLASSIFIED) return { id, label: L`Unclassified` };
    const color = colors.get(id);
    if (color) return colorCategory(color);
    return { id, label: colorCombinationLabel(id) };
}

function exactColor(record) {
    return record.colorCombination ?? UNCLASSIFIED;
}

function singleColorRank(id, colors) {
    if (id === colors.colorless.key) return -1;
    if (id.length === 1) return colors.index(id);
    return colors.keys.length;
}

function colorCombinationComparer(colors) {
    return (a, b) => singleColorRank(a, colors) - singleColorRank(b, colors)
        || a.length - b.length || a.localeCompare(b);
}

function colorCombinations(records, colors) {
    const ids = [...new Set(records.map(exactColor))];
    ids.sort(colorCombinationComparer(colors));
    return ids.map(id => colorCombinationCategory(id, colors));
}

function registerNumericDimension(registry, id, label) {
    registry.registerDimension(id, {
        label, values: record => [record[id]], compare: (a, b) => a - b
    });
    registry.registerField(id, { label, value: record => record[id] });
}

function colorCount(record) {
    return record.colorCount ?? UNCLASSIFIED;
}

function namedColorCounts() {
    return [
        L`Colorless`, L`Monocolor`, L`Two-color`, L`Three-color`, L`Four-color`,
        L`Five-color`
    ];
}

function colorCountLabel(count, named) {
    if (count === UNCLASSIFIED) return L`Unclassified`;
    return named[count] ?? L`${count}-color`;
}

function colorCountRank(count) {
    return count === UNCLASSIFIED ? Infinity : count;
}

function colorCountCategories(records) {
    const counts = [...new Set(records.map(colorCount))];
    counts.sort((a, b) => colorCountRank(a) - colorCountRank(b));
    const named = namedColorCounts();
    return counts.map(id => ({ id, label: colorCountLabel(id, named) }));
}

function registerColorDimensions(registry, colors) {
    registry.registerDimension('exact-color', {
        label: L`Exact color`, values: record => [exactColor(record)],
        categories: records => colorCombinations(records, colors)
    });
    registry.registerDimension('color-count', {
        label: L`Color count`, values: record => [colorCount(record)],
        categories: colorCountCategories
    });
}

function creatureShapeValues(record) {
    if (!record.creatureTypes.length) return [];
    return [record.creatureShape ?? 'unclassified'];
}

function registerCreatureDimensions(registry) {
    registry.registerDimension('creature-shape', {
        label: L`Creature shape`, values: creatureShapeValues,
        categories: [
            { id: 'square', label: L`Square` },
            { id: 'aggressive', label: L`Aggressive` },
            { id: 'defensive', label: L`Defensive` },
            { id: 'unclassified', label: L`Unclassified` }
        ]
    });
    registerNumericDimension(registry, 'power', L`Power`);
    registerNumericDimension(registry, 'toughness', L`Toughness`);
}

function registerTypeOverview(registry) {
    registry.registerDimension('card-type-overview', {
        label: L`Card type`,
        values: record => record.types.map(type => (
            OVERVIEW_TYPE_GROUPS.get(type) || type
        )),
        categories: OVERVIEW_TYPES.map(id => ({ id, label: localizeStatisticsText(id) }))
    });
}

function registerArtCredit(registry) {
    registry.registerDimension('art-credit', {
        label: L`Art credit`,
        values: record => [record.hasArtCredit ? 'credited' : 'missing'],
        categories: [
            { id: 'credited', label: L`Credited` },
            { id: 'missing', label: L`Missing art credit` }
        ]
    });
}

export function registerCardDimensions(registry, colors) {
    registerColorDimensions(registry, colors);
    registerCreatureDimensions(registry);
    registerArtCredit(registry);
    registerTypeOverview(registry);
}
