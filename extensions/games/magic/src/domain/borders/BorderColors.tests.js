import BorderColors from './BorderColors.js';
import { useGame } from '../../../../../../src/shared/testing/gameFixture.js';

function memoryManager(collection = []) {
    let count = 0;
    return {
        collection,
        create(name) {
            const item = { id: `custom_${++count}`, name, color: '#000000' };
            collection.push(item);
            return item;
        }
    };
}

describe('BorderColors', () => {
    useGame('magic');

    it('offers built-in canon borders before custom ones', () => {
        const purple = { id: 'custom_purple', name: 'Purple', color: '#8000ff' };
        const borders = new BorderColors(memoryManager([purple]));
        expect(borders.options.map(option => option.id))
            .toEqual(['black', 'white', 'silver', 'gold', 'custom_purple']);
        expect(borders.colorFor('custom_purple')).toBe('#8000ff');
    });

    it('draws unknown presets with the default black border', () => {
        const borders = new BorderColors(memoryManager());
        expect(borders.colorFor('custom_deleted')).toBe('#000000');
        expect(borders.colorFor(null)).toBe('#000000');
        expect(borders.searchName(null)).toBe('black');
    });

    it('chooses black text on light borders and white text on dark borders', () => {
        const brightGreen = {
            id: 'custom_green', name: 'Bright Green', color: '#4bd11a'
        };
        const darkNavy = { id: 'custom_navy', name: 'Dark Navy', color: '#1a2b4c' };
        const borders = new BorderColors(memoryManager([brightGreen, darkNavy]));
        expect(borders.textColorFor('black')).toBe('white');
        expect(borders.textColorFor('white')).toBe('black');
        expect(borders.textColorFor('silver')).toBe('black');
        expect(borders.textColorFor('gold')).toBe('black');
        expect(borders.textColorFor('custom_green')).toBe('black');
        expect(borders.textColorFor('custom_navy')).toBe('white');
        expect(borders.textColorFor(null)).toBe('white');
    });

    it('searches built-in borders by id and custom borders by name', () => {
        const purple = { id: 'custom_purple', name: 'Royal Purple', color: '#8000ff' };
        const borders = new BorderColors(memoryManager([purple]));
        expect(borders.searchName('white')).toBe('white');
        expect(borders.searchName('custom_purple')).toBe('royal purple');
    });

    it('moves saved hex colors onto matching or newly created presets', () => {
        const manager = memoryManager();
        const borders = new BorderColors(manager);
        const cards = [
            { front: { borderColor: '#FFFFFF' }, back: { borderColor: '#8000ff' } },
            { front: { borderColor: '#8000FF', adventure: { borderColor: null } } },
            { front: { borderColor: 'gold' } }
        ];
        borders.adoptLegacyColors(cards);
        expect(cards[0].front.borderColor).toBe('white');
        expect(manager.collection).toEqual([
            { id: 'custom_1', name: '#8000ff', color: '#8000ff' }
        ]);
        expect(cards[0].back.borderColor).toBe('custom_1');
        expect(cards[1].front.borderColor).toBe('custom_1');
        expect(cards[1].front.adventure.borderColor).toBeNull();
        expect(cards[2].front.borderColor).toBe('gold');
    });

    describe('auto presets', () => {
        const fusion = {
            id: 'custom_fusion', name: 'Fusion', color: '#ff00ff',
            conditions: [{ kind: 'keyword', value: 'Flying' }]
        };
        const legends = {
            id: 'custom_legends', name: 'Legends', color: '#c0a000',
            conditions: [{ kind: 'type', value: 'Legendary' }]
        };
        const manual = { id: 'custom_manual', name: 'Manual', color: '#123456' };
        const project = { defaultBorderColor: 'white' };
        const borders = () => new BorderColors(memoryManager([manual, fusion, legends]));

        it('chooses the first custom border whose condition matches', () => {
            const face = { superType: 'Legendary Creature', rulesText: 'Flying' };
            expect(borders().autoPresetId(face, project)).toBe('custom_fusion');
            const legend = { superType: 'Legendary Creature', subType: 'Elf' };
            expect(borders().autoPresetId(legend, project)).toBe('custom_legends');
        });

        it('falls back to the project default when nothing matches', () => {
            const face = { superType: 'Creature', rulesText: 'Trample' };
            expect(borders().autoPresetId(face, project)).toBe('white');
            expect(borders().autoPresetId(face, {})).toBe('black');
            expect(borders().autoPresetId(face, { defaultBorderColor: 'custom_gone' }))
                .toBe('black');
        });

        it('matches every word of a type condition, ignoring case', () => {
            const elves = {
                id: 'custom_elves', name: 'Elves', color: '#00aa00',
                conditions: [{ kind: 'type', value: 'creature elf' }]
            };
            const elfBorders = new BorderColors(memoryManager([elves]));
            const elf = { superType: 'Creature', subType: 'Elf Druid' };
            const human = { superType: 'Creature', subType: 'Human' };
            expect(elfBorders.autoPresetId(elf, project)).toBe('custom_elves');
            expect(elfBorders.autoPresetId(human, project)).toBe('white');
        });

        it('ignores empty and unknown conditions', () => {
            const odd = {
                id: 'custom_odd', name: 'Odd', color: '#000001',
                conditions: [{ kind: 'mystery', value: 'x' }]
            };
            const blank = {
                id: 'custom_blank', name: 'Blank', color: '#000002',
                conditions: [{ kind: 'type', value: ' ' }]
            };
            const oddBorders = new BorderColors(memoryManager([odd, blank]));
            const face = { superType: 'Creature' };
            expect(oddBorders.autoPresetId(face, project)).toBe('white');
        });
    });
});
