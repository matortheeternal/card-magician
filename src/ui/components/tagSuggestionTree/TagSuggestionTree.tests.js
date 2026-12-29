import { LatticeDataTree, register } from '@lattice-elements/lattice';
import './TagSuggestionTree.js';
import { tagManager } from '../../../domain/game/tagManager.js';

register(LatticeDataTree);

describe('TagSuggestionTree', () => {
    let element;

    function rows() {
        return [...element.querySelectorAll('[role="treeitem"]')];
    }

    function rowFor(label) {
        return rows().find(row => row.textContent.startsWith(label));
    }

    function press(row, key) {
        row.focus();
        const init = { key, bubbles: true, cancelable: true };
        row.dispatchEvent(new KeyboardEvent('keydown', init));
    }

    beforeEach(() => {
        spyOn(tagManager, 'find').and.returnValue(null);
        element = document.createElement('cm-tag-suggestion-tree');
        element.style.display = 'block';
        document.body.append(element);
        element.tree.style.height = '160px';
    });

    afterEach(() => {
        element.remove();
    });

    it('virtualizes large tag lists while preserving all decisions', () => {
        const cards = [{ name: 'Alpha' }, { name: 'Beta' }];
        element.groups = Array.from({ length: 200 }, (_, index) => ({
            tag: `tag-${index}`,
            cards
        }));

        expect(rows().length).toBeGreaterThan(0);
        expect(rows().length).toBeLessThan(30);
        expect(element.decisions.get(cards[0]).accepted.length).toBe(200);
        expect(element.decisions.get(cards[1]).accepted.length).toBe(200);
    });

    it('checks groups and cards separately from expanding them', () => {
        const alpha = { name: 'Alpha' };
        const beta = { name: 'Beta' };
        element.groups = [{ tag: 'draw', cards: [alpha, beta] }];
        const group = rowFor('draw');
        expect(group.getAttribute('aria-checked')).toBe('true');

        group.querySelector('[data-chevron]').click();
        expect(group.getAttribute('aria-expanded')).toBe('true');
        expect(group.getAttribute('aria-checked')).toBe('true');

        rowFor('Alpha').click();
        expect(rowFor('Alpha').getAttribute('aria-checked')).toBe('false');
        expect(group.getAttribute('aria-checked')).toBe('mixed');
        expect(group.querySelector('input').indeterminate).toBeTrue();
        expect(element.decisions.get(alpha)).toEqual({
            accepted: [], declined: ['draw']
        });
        expect(element.decisions.get(beta)).toEqual({
            accepted: ['draw'], declined: []
        });

        press(group, ' ');
        expect(group.getAttribute('aria-checked')).toBe('true');
        expect(rowFor('Alpha').getAttribute('aria-checked')).toBe('true');
        expect(element.decisions.get(alpha)).toEqual({
            accepted: ['draw'], declined: []
        });
    });

    it('reports each change to the checks', () => {
        const changes = jasmine.createSpy('change');
        element.addEventListener('cm-suggestion-selection-change', changes);
        element.groups = [{ tag: 'draw', cards: [{ name: 'Alpha' }] }];

        press(rowFor('draw'), 'Enter');
        rowFor('draw').querySelector('[data-chevron]').click();

        expect(changes).toHaveBeenCalledTimes(1);
        expect(rowFor('draw').getAttribute('aria-checked')).toBe('false');
    });

    it('shows the empty message when there are no groups', () => {
        element.groups = [];
        expect(element.emptyMessage.hidden).toBeFalse();
        expect(element.tree.hidden).toBeTrue();
    });
});
