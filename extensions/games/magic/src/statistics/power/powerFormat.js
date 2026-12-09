const L = localize('game-magic-statistics');
const signed = new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 1, signDisplay: 'exceptZero'
});
const plain = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

function orDash(format) {
    return value => value === null ? '—' : format(value);
}

export const formatPoints = orDash(value => plain.format(value));
export const formatPointGap = orDash(value => signed.format(value));
export const formatWinRate = orDash(value => signed.format(value));

export const describePoints = orDash(value => L`${plain.format(value)} points`);
export const describePointGap = orDash(
    value => L`${signed.format(value)} points from the curve`
);
export const describeWinRate = orDash(
    value => L`${signed.format(value)} percentage points`
);
