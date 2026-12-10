import compareRowPTs from './compareRowPTs.js';
import compareRowManaCosts from './compareRowManaCosts.js';
import compareRowRarity from './compareRarity.js';
import compareRowColors from './compareRowColors.js';
import compareRowCNs from './compareRowCNs.js';
import { getCardFaceColors } from '../../domain/ColorIdentity.js';
import { collect, collectMap } from './faceValues.js';
import { buildCardColumns } from './cardColumns.js';
import { buildEstimateColumns } from './estimateColumns.js';

const L = localize('game-magic-columns');

function collectUnique(row, fn, separator = ', ') {
    const values = new Set([
        ...fn(row.front),
        ...fn(row.front.bottom),
        ...fn(row.front.top),
        ...fn(row.front.adventure),
        ...fn(row.back),
        ...fn(row.back?.bottom),
        ...fn(row.back?.top),
        ...fn(row.back?.adventure),
    ]);
    return [...values].join(separator);
}

function buildDefaultColumns() {
    return [{
        id: 'name',
        label: L`Name`,
        width: '240px',
        data: row => collect(row, 'name')
    }, {
        id: 'cost',
        label: L`Cost`,
        title: L`Mana Cost`,
        width: '75px',
        data: row => collectMap(row, f => {
            if (!f.manaCost?.toString) return '';
            return f.manaCost.toString().toUpperCase();
        }),
        compare: compareRowManaCosts
    }, {
        id: 'cmc',
        label: L`CMC`,
        title: L`Mana Value`,
        width: '50px',
        data: row => collectMap(row, f => {
            if (!f.manaCost?.cmc) return '';
            return f.manaCost.cmc.toString();
        }),
        compare: (a, b) => {
            return (parseInt(a.data.cmc) || 0)
                 - (parseInt(b.data.cmc) || 0);
        }
    }, {
        id: 'typeLine',
        label: L`Type Line`,
        width: '280px',
        data: row => collectMap(row, f => {
            if (!f.superType && !f.subType) return '';
            if (!f.subType) return f.superType;
            return `${f.superType || ''} — ${f.subType}`;
        })
    }, {
        id: 'pt',
        label: L`P/T`,
        title: L`Power / Toughness`,
        width: '60px',
        data: row => collectMap(row, f => {
            if (!f.power && !f.toughness) return '';
            return `${f.power || ''} / ${f.toughness || ''}`;
        }),
        compare: compareRowPTs
    }, {
        id: 'color',
        label: L`Color`,
        width: '150px',
        data: row => collectUnique(row, f => {
            if (!f) return [];
            return getCardFaceColors(f).map(c => activeGame.colors.name(c.char));
        }),
        compare: compareRowColors
    }, {
        id: 'rarity',
        label: L`Rarity`,
        width: '75px',
        data: row => {
            if (!row.front.rarity) return '';
            return row.front.rarity.slice(0, 1).toUpperCase()
                   + row.front.rarity.slice(1);
        },
        compare: compareRowRarity
    }, {
        id: 'collectorNumber',
        label: L`#`,
        title: L`Collector Number`,
        width: '50px',
        data: row => {
            const number = row.front.collectorNumber
                || row.front.autoCollectorNumber
                || '0';
            return number.padStart(4, '0');
        },
        compare: compareRowCNs
    }];
}

export function buildColumns() {
    return [...buildDefaultColumns(), ...buildCardColumns(), ...buildEstimateColumns()];
}
