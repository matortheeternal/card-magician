import customColorEntries from './customColorEntries.js';

function cardskin(id, colors) {
    return { id, name: `${id} skin`, metadata: { colors } };
}

describe('Custom color entries', () => {
    const silverSkin = cardskin('voyager', {
        i: { name: 'Silver', color: '#9c92b3' },
        p: { color: '#c05bd4' }
    });

    it('lists cardskin colors before project colors', () => {
        const orange = { name: 'Orange', enabled: true };
        const entries = customColorEntries([orange], [silverSkin]);
        expect(entries.map(entry => entry.name)).toEqual(['Silver', 'P', 'Orange']);
        expect(entries.map(entry => entry.isFromCardskin)).toEqual([true, true, false]);
    });

    it('pairs a cardskin color with the project color bound to it', () => {
        const binding = { id: 'voyager', color: 'i' };
        const silver = { name: 'Argent', enabled: false, cardskin: binding };
        const [entry, ...rest] = customColorEntries([silver], [silverSkin]);
        expect(entry.item).toBe(silver);
        expect(entry.name).toBe('Argent');
        expect(entry.isEnabled).toBeFalse();
        expect(rest.map(other => other.item)).toEqual([null]);
    });

    it('keeps colors bound to a missing cardskin as project colors', () => {
        const binding = { id: 'gone', color: 'g' };
        const orphan = { name: 'Gold', enabled: true, cardskin: binding };
        const [entry] = customColorEntries([orphan], []);
        expect(entry.item).toBe(orphan);
        expect(entry.isFromCardskin).toBeFalse();
    });

    it('creates a project color from cardskin defaults when first enabled', () => {
        const [entry] = customColorEntries([], [silverSkin]);
        const manager = { create: name => ({ name, enabled: true, recolorBase: 'w' }) };
        entry.setEnabled(true, manager);
        expect(entry.item).toEqual({
            name: 'Silver', enabled: true, recolorBase: 'w', symbol: 'I',
            color: '#9c92b3', cardskin: { id: 'voyager', color: 'i' }
        });
        entry.setEnabled(false, manager);
        expect(entry.item.enabled).toBeFalse();
    });
});
