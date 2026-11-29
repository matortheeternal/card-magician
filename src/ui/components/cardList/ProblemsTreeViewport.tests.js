import ProblemsTree from './ProblemsTree.js';
import ProblemsTreeViewport from './ProblemsTreeViewport.js';

function finding(key) {
    return { inspectionId: 'wording', title: 'Wording', key, message: key };
}

describe('Problems tree viewport', () => {
    let region, tree, viewport, results, activate;

    beforeEach(() => {
        region = document.createElement('div');
        Object.assign(region.style, { height: '96px', overflow: 'auto' });
        tree = document.createElement('div');
        tree.style.position = 'relative';
        region.append(tree);
        document.body.append(region);
        activate = jasmine.createSpy('activate');
        viewport = new ProblemsTreeViewport(region, tree, activate);
        results = new ProblemsTree('Results', new Map());
    });

    afterEach(() => {
        viewport.disconnect();
        region.remove();
    });

    function key(value) {
        tree.dispatchEvent(new KeyboardEvent('keydown', { key: value }));
    }

    it('bounds mounted rows and activates offscreen results by keyboard', () => {
        for (let index = 0; index < 2000; index++)
            results.setCard({ name: String(index) }, [finding(String(index))]);
        viewport.reset([results.root]);
        expect(tree.children.length).toBeLessThan(20);

        key('End');
        const activeId = tree.getAttribute('aria-activedescendant');
        const active = document.getElementById(activeId);
        expect(active.textContent).toBe('1999');
        expect(active.getAttribute('aria-level')).toBe('4');
        expect(tree.children.length).toBeLessThan(20);
        key('Enter');
        expect(activate.calls.mostRecent().args[0].value.key).toBe('1999');

        viewport.setExpanded(false);
        expect(tree.children.length).toBe(1);
        const collapsedFocus = tree.getAttribute('aria-activedescendant');
        expect(collapsedFocus).toBe(results.root.id);
        viewport.setExpanded(true);
        expect(tree.children.length).toBeLessThan(20);
    });

    it('keeps the scroll anchor and focused row when findings arrive above it', () => {
        region.style.height = '48px';
        const first = { name: 'first' };
        results.setCard(first, [finding('one')]);
        const last = { name: 'last' };
        results.setCard(last, [finding('last')]);
        viewport.reset([results.root]);
        key('End');
        const focused = tree.getAttribute('aria-activedescendant');
        const before = region.scrollTop;

        results.setCard(first, [finding('one'), finding('two')]);
        viewport.refresh();
        expect(results.root.count).toBe(3);
        expect(tree.getAttribute('aria-activedescendant')).toBe(focused);
        expect(region.scrollTop - before).toBe(24);
    });

    it('updates counts and removes empty groups when a finding disappears', () => {
        const card = { name: 'First' };
        results.setCard(card, [finding('one'), finding('two')]);
        results.setCard(card, [finding('two')]);
        expect(results.root.count).toBe(1);
        results.setCard(card, []);
        expect(results.root.count).toBe(0);
        expect(results.root.children.size).toBe(0);
        results.setCard(card, [finding('three')]);
        expect(results.root.children.size).toBe(1);
    });
});
