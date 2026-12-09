import CardPower from '../../statistics/power/CardPower.js';
import { formatPoints, formatWinRate } from '../../statistics/power/powerFormat.js';
import {
    formatSpeedNumber, speedLabel, speedScore
} from '../../statistics/power/speedScore.js';

const L = localize('game-magic-card-estimates');
const MAX_SPEED_SCORE = 30;
const FACTOR_LIMIT = 4;

const SPEED_SUBTEXTS = [
    { below: -5, text: () => L`Strong in aggro decks` },
    { below: 5, text: () => L`Strong in midrange decks` },
    { below: Infinity, text: () => L`Strong in control decks` }
];

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function speedDirection(offset) {
    if (offset > 0) return 'fast';
    if (offset < 0) return 'slow';
    return 'neutral';
}

function speedSubtext(score) {
    return SPEED_SUBTEXTS.find(band => score < band.below).text();
}

function buildSpeedTooltip(label, formattedScore) {
    const summary = L`${label} (${formattedScore}).`;
    const explanation = L([
        'Estimated change in game length in hundredths of a turn from '
        + '17lands Premier Draft data.'
    ]);
    return `${summary} ${explanation}`;
}

function buildSpeedEstimate(power) {
    const score = speedScore(power.speed);
    if (score === null) return null;
    const offset = clamp(-score / MAX_SPEED_SCORE, -1, 1);
    const positionPercent = (offset + 1) * 50;
    const fillStartPercent = offset < 0 ? positionPercent : 50;
    const fillWidthPercent = Math.abs(offset) * 50;
    const intensityPercent = Math.round(Math.abs(offset) * 100);
    const mixPercent = 25 + Math.round(0.75 * intensityPercent);
    const label = speedLabel(score);
    const formattedScore = formatSpeedNumber(score);
    return {
        score,
        formattedScore,
        label,
        subtext: speedSubtext(score),
        direction: speedDirection(offset),
        positionPercent,
        fillStartPercent,
        fillWidthPercent,
        mixPercent,
        tooltip: buildSpeedTooltip(label, formattedScore)
    };
}

function withBreakdown(description, lines) {
    if (!lines.length) return description;
    return `${description} ${lines.join(', ')}.`;
}

function buildWinRateEstimate(power) {
    if (power.winRate === null) return null;
    const factors = power.winRateFactors.slice(0, FACTOR_LIMIT);
    const description = L([
        'Estimated Limited win rate relative to the set average (in percentage '
        + 'points), fitted to 17lands Premier Draft data.'
    ]);
    return {
        value: power.winRate,
        formatted: `${formatWinRate(power.winRate)}%`,
        tooltip: withBreakdown(description, factors)
    };
}

function buildPowerScoreEstimate(power) {
    const points = power.creaturePoints;
    if (!points) return null;
    const description = L`Creature power metric based on Distraction Makers' video.`;
    return {
        value: points.total,
        formatted: formatPoints(points.total),
        tooltip: withBreakdown(description, points.lines)
    };
}

export function buildCardEstimates(card, game, project) {
    if (!card?.front || !game?.oracleAssistance) return null;
    const power = new CardPower(card, game, project);
    const speed = buildSpeedEstimate(power);
    const winRate = buildWinRateEstimate(power);
    const powerScore = buildPowerScoreEstimate(power);
    if (!speed && !winRate && !powerScore) return null;
    return {
        speed,
        winRate,
        powerScore,
        isFullyRecognized: power.isFullyRecognized
    };
}
