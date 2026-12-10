import CardPower from '../../statistics/power/CardPower.js';
import { formatPoints, formatWinRate } from '../../statistics/power/powerFormat.js';
import { formatSpeedScore, speedScore } from '../../statistics/power/speedScore.js';
import compareNumbers from './compareNumbers.js';

const L = localize('game-magic-columns');

function cardPower(card) {
    return new CardPower(card, activeGame, window.activeProject);
}

function formatPercent(value) {
    return value === null ? '—' : `${formatWinRate(value)}%`;
}

function estimateColumn(column) {
    return { ...column, hiddenByDefault: true, compare: compareNumbers(column.id) };
}

export function buildEstimateColumns() {
    return [{
        id: 'speed',
        label: L`Speed`,
        title: L`Estimated Speed`,
        width: '150px',
        data: card => speedScore(cardPower(card).speed),
        format: formatSpeedScore
    }, {
        id: 'winRate',
        label: L`Est. WR%`,
        title: L`Estimated WR%`,
        width: '80px',
        data: card => cardPower(card).winRate,
        format: formatPercent
    }, {
        id: 'powerScore',
        label: L`Est. Power`,
        title: L`Estimated Power Score`,
        width: '90px',
        data: card => cardPower(card).creaturePoints?.total ?? null,
        format: formatPoints
    }].map(estimateColumn);
}
