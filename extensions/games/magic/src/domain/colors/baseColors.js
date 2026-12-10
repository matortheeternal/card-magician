const L = localize('game-magic');

function baseColor(key, label, tone, tagStyle, chartColor) {
    return { key, label, tone, tagStyle, chartColor };
}

export const BASE_COLORS = [
    baseColor('w', () => L`White`, 'white', 'ivory', '#e8dca4'),
    baseColor('u', () => L`Blue`, 'blue', 'blue', '#63b5ed'),
    baseColor('b', () => L`Black`, 'black', 'violet', '#b397ce'),
    baseColor('r', () => L`Red`, 'red', 'red', '#ed8179'),
    baseColor('g', () => L`Green`, 'green', 'green', '#75c79b')
];

export const MULTICOLOR = {
    ...baseColor('m', () => L`Multicolor`, 'multicolor', undefined, '#d9ad51'),
    iconPath: 'multicolor.svg'
};

export const COLORLESS = baseColor(
    'c', () => L`Colorless`, 'colorless', undefined, '#aab4c0'
);
