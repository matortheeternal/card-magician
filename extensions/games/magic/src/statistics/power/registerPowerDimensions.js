import { archetypePairCategories, archetypePairs } from './archetypePairs.js';
import { canonFlagCategories, canonFlagIds } from './canonFlags.js';

const L = localize('game-magic-statistics');
const SUMMARY_FACTORS = 2;

function cardCategories(records, label) {
    return records.map(record => ({ id: record.analysisId, label: label(record) }));
}

function ratedCardLabel(record) {
    const factors = record.power.winRateFactors.slice(0, SUMMARY_FACTORS);
    if (!factors.length) return record.name;
    return `${record.name} (${factors.join(', ')})`;
}

function curveCardLabel(record) {
    return L`${record.name} (mana value ${record.manaValue})`;
}

function registerSingleColumn(registry, id, label) {
    registry.registerDimension(id, {
        label, categories: () => [{ id: 'all', label }], values: () => ['all']
    });
}

function registerCardDimensions(registry) {
    registry.registerDimension('rated-card', {
        label: L`Card`, values: record => [record.analysisId],
        categories: records => cardCategories(records, ratedCardLabel)
    });
    registry.registerDimension('curve-card', {
        label: L`Creature`, values: record => [record.analysisId],
        categories: records => cardCategories(records, curveCardLabel)
    });
}

function registerGroupDimensions(registry) {
    registry.registerDimension('canon-flag', {
        label: L`Beyond canon`, values: canonFlagIds, categories: canonFlagCategories
    });
    registry.registerDimension('archetype-pair', {
        label: L`Color pair`, values: archetypePairs,
        categories: archetypePairCategories()
    });
    registry.registerDimension('recognition', {
        label: L`Rules text`,
        categories: [
            { id: 'recognized', label: L`Fully recognized` },
            { id: 'partial', label: L`Partly recognized` }
        ],
        values: record => [record.power.isFullyRecognized ? 'recognized' : 'partial']
    });
}

export function registerPowerDimensions(registry) {
    registerCardDimensions(registry);
    registerGroupDimensions(registry);
    registerSingleColumn(registry, 'power-cards', L`Cards`);
    registerSingleColumn(registry, 'win-rate-column', L`Estimated win rate`);
    registerSingleColumn(registry, 'curve-gap-column', L`Points above curve`);
    registerSingleColumn(registry, 'speed-column', L`Speed score`);
}
