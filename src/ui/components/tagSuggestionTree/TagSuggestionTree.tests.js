import './TagSuggestionTree.js';
import { tagManager } from '../../../domain/game/tagManager.js';

describe('TagSuggestionTree', () => {
    let element;

    beforeEach(() => {
        spyOn(tagManager, 'find').and.returnValue(null);
        element = document.createElement('cm-tag-suggestion-tree');
        element.style.display = 'block';
        element.style.height = '160px';
        element.style.overflow = 'auto';
        document.body.append(element);
    });

    afterEach(() => {
        element.remove();
    });

    it('virtualizes large tag lists while preserving all decisions', () => {
        const cards = [{ name: 'Alpha' }, { name: 'Beta' }];
        const groups = Array.from({ length: 200 }, (_, index) => ({
            tag: `tag-${index}`,
            cards
        }));
        element.groups = groups;

        const mounted = element.querySelectorAll('.suggestion-row').length;
        expect(mounted).toBeGreaterThan(0);
        expect(mounted).toBeLessThan(30);
        expect(element.decisions.get(cards[0]).accepted.length).toBe(200);
        expect(element.decisions.get(cards[1]).accepted.length).toBe(200);
    });

    it('expands groups, tracks partial selection, and updates decisions', () => {
        const alpha = { name: 'Alpha' };
        const beta = { name: 'Beta' };
        element.groups = [{ tag: 'draw', cards: [alpha, beta] }];

        const groupRow = element.querySelector('.suggestion-group[data-group="0"]');
        expect(element.querySelectorAll('.suggestion-card').length).toBe(0);

        groupRow.querySelector('.suggestion-disclosure').click();
        expect(element.querySelectorAll('.suggestion-card').length).toBe(2);

        const firstCard = element.querySelector('.suggestion-card[data-card="0"]');
        firstCard.querySelector('.suggestion-checkbox').click();

        const groupCheckbox = groupRow.querySelector('.suggestion-checkbox');
        expect(groupCheckbox.checked).toBeFalse();
        expect(groupCheckbox.indeterminate).toBeTrue();
        expect(element.decisions.get(alpha)).toEqual({
            accepted: [], declined: ['draw']
        });
        expect(element.decisions.get(beta)).toEqual({
            accepted: ['draw'], declined: []
        });

        groupCheckbox.click();
        expect(groupCheckbox.checked).toBeTrue();
        expect(groupCheckbox.indeterminate).toBeFalse();
        expect(element.decisions.get(alpha)).toEqual({
            accepted: ['draw'], declined: []
        });
    });

    it('shows the empty message when there are no groups', () => {
        element.groups = [];
        expect(element.emptyMessage.hidden).toBeFalse();
        expect(element.tree.hidden).toBeTrue();
    });
});
