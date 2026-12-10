import ColorIdentity from '../../domain/ColorIdentity.js';
import { getCardFaces, getCardModels } from '../../domain/cardModels.js';
import { getPrimaryType } from '../../domain/cardTraits/cardTypes.js';
import { compareColorLists } from './compareRowColors.js';
import { colorIndex } from '../../domain/colors/colorOrder.js';
import { collect, collectMap } from './faceValues.js';

const L = localize('game-magic-columns');

function colorIdentity(card) {
    const faceColors = face => ColorIdentity.commanderColors(face);
    const colors = new Set(getCardModels(card).flatMap(faceColors));
    return [...colors].map(color => color.toUpperCase())
        .sort((a, b) => colorIndex(a) - colorIndex(b));
}

function compareColorIdentities(a, b) {
    return compareColorLists([...a.data.colorIdentity], [...b.data.colorIdentity]);
}

function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function illustrators(card) {
    const fallback = window.activeProject?.illustrator;
    const names = getCardFaces(card).map(face => face.illustrator || fallback);
    return [...new Set(names.filter(Boolean))].join(', ');
}

function hidden(column) {
    return { ...column, hiddenByDefault: true };
}

export function buildCardColumns() {
    return [{
        id: 'type',
        label: L`Type`,
        width: '160px',
        data: card => collectMap(card, getPrimaryType)
    }, {
        id: 'subtype',
        label: L`Subtype`,
        width: '160px',
        data: card => collect(card, 'subType')
    }, {
        id: 'colorIdentity',
        label: L`Identity`,
        title: L`Color Identity`,
        width: '75px',
        data: card => colorIdentity(card).join(''),
        compare: compareColorIdentities
    }, {
        id: 'keywords',
        label: L`Keywords`,
        width: '200px',
        data: card => (card.keywords ?? []).map(capitalize).join(', ')
    }, {
        id: 'illustrator',
        label: L`Illustrator`,
        width: '160px',
        data: illustrators
    }].map(hidden);
}
