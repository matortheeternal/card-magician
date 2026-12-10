import element from './element.js';
import { pieCustomColors } from '../../../domain/inspections/customColorPie.js';

function checksColorPie(color, pieIds) {
    return !color.isCustom || pieIds.has(color.id);
}

export function inspectionColors() {
    const pieIds = new Set(pieCustomColors().map(color => color.id));
    return activeGame.colors.all.filter(color => checksColorPie(color, pieIds));
}

export function colorLabel(color) {
    return activeGame.colors.name(color);
}

export function colorIcon(color) {
    const image = element('img');
    image.src = activeGame.colors.icon(color);
    image.alt = '';
    return image;
}
