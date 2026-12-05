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
});
