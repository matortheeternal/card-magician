const L = localize('game-magic-statistics');
const TURNS_TO_SCORE = 100;
const integer = new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 0, signDisplay: 'exceptZero'
});

const SPEED_BANDS = [
    { below: -15, label: () => L`Very aggressive` },
    { below: -5, label: () => L`Aggressive` },
    { below: 5, label: () => L`Midrange` },
    { below: 15, label: () => L`Controlling` },
    { below: Infinity, label: () => L`Very controlling` }
];

export function speedScore(turns) {
    return turns === null ? null : turns * TURNS_TO_SCORE;
}

export function speedLabel(score) {
    return SPEED_BANDS.find(band => score < band.below).label();
}

export function formatSpeedNumber(score) {
    if (score === null) return '—';
    return integer.format(score);
}

export function formatSpeedScore(score) {
    if (score === null) return '—';
    return `${speedLabel(score)} (${integer.format(score)})`;
}

export function describeSpeedScore(score) {
    if (score === null) return '—';
    return L`${speedLabel(score)}, speed score ${integer.format(score)}`;
}
