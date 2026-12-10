import {
    describePointGap, describePoints, describeWinRate,
    formatPointGap, formatPoints, formatWinRate
} from './powerFormat.js';
import {
    describeSpeedScore, formatSpeedNumber, formatSpeedScore, speedScore
} from './speedScore.js';
import { average, median } from '../textAnalysis.js';

const L = localize('game-magic-statistics');
const FACTOR_LINES = 4;

function explainPoints(record) {
    return { title: record.name, lines: record.cardPower.creaturePoints?.lines ?? [] };
}

function explainWinRate(record) {
    const lines = record.cardPower.winRateFactors.slice(0, FACTOR_LINES);
    return { title: record.name, lines };
}

function registerFields(registry) {
    registry.registerField('creature-points', {
        label: L`Creature points`,
        value: record => record.cardPower.creaturePoints?.total ?? null,
        explain: explainPoints
    });
    registry.registerField('points-above-curve', {
        label: L`Points above curve`,
        value: record => record.pointsAboveCurve ?? null,
        explain: explainPoints
    });
    registry.registerField('win-rate', {
        label: L`Estimated win rate`,
        value: record => record.cardPower.winRate,
        explain: explainWinRate
    });
    registry.registerField('speed', {
        label: L`Speed score`,
        value: record => speedScore(record.cardPower.speed)
    });
}

function registerMeasures(registry) {
    const measures = [
        ['median-points', L`Median points`, 'creature-points', median,
         formatPoints, describePoints],
        ['points-above-curve', L`Points above curve`, 'points-above-curve', average,
         formatPointGap, describePointGap],
        ['median-win-rate', L`Median win rate`, 'win-rate', median,
         formatWinRate, describeWinRate],
        ['average-win-rate', L`Average win rate`, 'win-rate', average,
         formatWinRate, describeWinRate],
        ['average-speed', L`Average speed score`, 'speed', average,
         formatSpeedScore, describeSpeedScore],
        ['average-speed-score', L`Average speed score`, 'speed', average,
         formatSpeedNumber, describeSpeedScore]
    ];
    for (const [id, label, field, reduce, format, describe] of measures)
        registry.registerMeasure(id, { label, field, reduce, format, describe });
}

export function registerPowerFields(registry) {
    registerFields(registry);
    registerMeasures(registry);
}
