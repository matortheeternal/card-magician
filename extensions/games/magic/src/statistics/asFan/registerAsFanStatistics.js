import { colorPairCategories, colorPairsWithin } from './colorPairs.js';
import { REMOVAL_TARGETS, removalMethodCategories } from './removal.js';
import reports from './asFanReports.json';
import { localizeReport, localizeStatisticsText } from '../localization.js';
import { CARD_TYPES } from '../cardRecord.js';

const L = localize('game-magic-statistics');

function hasFixing(record) {
    return record.fixingColors.length > 1;
}

function goldPairs(record) {
    return colorPairsWithin(record.colorCombination ?? '');
}

const PAIR_ROLES = [
    { id: 'gold', test: record => goldPairs(record).length > 0 },
    { id: 'fixing', test: hasFixing }
];

function flagDimensions() {
    return [
        { id: 'removal', label: L`Removal`, test: record => record.isRemoval },
        {
            id: 'creature-removal', label: L`Creature removal`,
            test: record => record.removalTargets.includes('creature')
        },
        { id: 'fixing', label: L`Fixing`, test: hasFixing },
        {
            id: 'creature', label: L`Creatures`,
            test: record => record.types.includes('Creature')
        },
        { id: 'legendary', label: L`Legendary`, test: record => record.isLegendary }
    ];
}

function pairRoles(record) {
    return PAIR_ROLES.filter(role => role.test(record)).map(role => role.id);
}

function registerFlag(registry, { id, label, test }) {
    registry.registerDimension(id, {
        label, values: record => [test(record) ? id : 'other'],
        categories: [{ id, label }, { id: 'other', label: L`Other cards` }]
    });
    registry.registerFilter(id, { label, test });
}

function registerRemovalTargetFilters(registry) {
    for (const target of REMOVAL_TARGETS) {
        registry.registerFilter(`removes-${target.id}`, {
            label: target.label(),
            test: record => record.removalTargets.includes(target.id)
        });
    }
}

const PACK_HIGHLIGHTS = ['creature-removal', 'removal', 'fixing', 'legendary'];

function registerPackHighlights(registry, flags) {
    const highlights = flags.filter(flag => PACK_HIGHLIGHTS.includes(flag.id));
    registry.registerDimension('pack-highlight', {
        label: L`Cards`,
        categories: highlights.map(({ id, label }) => ({ id, label })),
        values: record => highlights.filter(flag => flag.test(record))
            .map(flag => flag.id)
    });
}

function registerTagDimensions(registry) {
    const byName = (a, b) => a.localeCompare(b);
    registry.registerDimension('tag', {
        label: L`Tag`, values: record => record.tags, compare: byName
    });
    registry.registerDimension('set-mechanic', {
        label: L`Set mechanic`, values: record => record.setMechanics, compare: byName
    });
    registry.registerDimension('keyword', {
        label: L`Keyword`, values: record => record.keywords, compare: byName
    });
    registry.registerDimension('removal-method', {
        label: L`Removal method`, values: record => record.removalMethods,
        categories: removalMethodCategories()
    });
}

function presentCardTypes(records) {
    const present = type => records.some(record => record.types.includes(type));
    const types = CARD_TYPES.filter(present);
    return types.map(id => ({ id, label: localizeStatisticsText(id) }));
}

function registerCardTypeDimension(registry) {
    registry.registerDimension('present-card-type', {
        label: L`Card type`, values: record => record.types, categories: presentCardTypes
    });
}

function registerColorPairDimensions(registry) {
    registry.registerDimension('color-pair', {
        label: L`Color pair`, categories: colorPairCategories(),
        values: record => [...goldPairs(record), ...colorPairsWithin(record.fixingColors)]
    });
    registry.registerDimension('pair-role', {
        label: L`Pair support`, values: pairRoles,
        categories: [
            { id: 'gold', label: L`Gold cards`, color: '#d9ad51' },
            { id: 'fixing', label: L`Fixing`, color: '#aab4c0' }
        ]
    });
}

export function registerAsFanStatistics(registry) {
    registry.packEligible = record => !record.isTokenOrEmblem;
    const flags = flagDimensions();
    for (const flag of flags) registerFlag(registry, flag);
    registerPackHighlights(registry, flags);
    registerRemovalTargetFilters(registry);
    registerTagDimensions(registry);
    registerCardTypeDimension(registry);
    registerColorPairDimensions(registry);
    for (const [id, definition] of Object.entries(reports))
        registry.registerReport(id, localizeReport(definition));
}
