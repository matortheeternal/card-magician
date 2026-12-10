import element from './element.js';
import { pieCustomColors } from '../../../domain/inspections/customColorPie.js';

const L = localize('game-magic');

export const COLORS = { W: L`White`, U: L`Blue`, B: L`Black`, R: L`Red`, G: L`Green` };

export function inspectionColors() {
    const base = Object.entries(COLORS)
        .map(([id, name]) => ({ id, name, isCustom: false }));
    const custom = pieCustomColors().map(color => ({
        id: color.id,
        name: color.name,
        isCustom: true
    }));
    return [...base, ...custom];
}

export function colorLabel(color) {
    if (COLORS[color]) return COLORS[color];
    const custom = activeGame.customManaSymbols?.customColor(color);
    return custom?.name ?? color;
}

export function colorIcon(color) {
    const image = element('img');
    image.src = activeGame.symbols.resolveColorSymbolIcon(color.toLowerCase());
    image.alt = '';
    return image;
}
