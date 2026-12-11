import '../chart/Chart.js';
import './ProjectStats.js';
import { useGame } from '../../../shared/testing/gameFixture.js';

function fakeMediaQuery(matches) {
    const listeners = new Set();
    return {
        matches,
        addEventListener(_type, listener) { listeners.add(listener); },
        removeEventListener(_type, listener) { listeners.delete(listener); },
        setMatches(next) {
            this.matches = next;
            for (const listener of listeners) listener({ matches: next });
        }
    };
}

describe('ProjectStats drawer', () => {
    useGame('magic');

    let media;
    let element;
    const project = { cards: [] };

    beforeEach(() => {
        media = fakeMediaQuery(true);
        spyOn(window, 'matchMedia').and.returnValue(media);
        element = document.createElement('cm-project-stats');
        document.body.append(element);
        element.project = project;
    });

    afterEach(() => {
        element.remove();
    });

    function selectCards() {
        element.dispatchEvent(new CustomEvent('chart-selection', {
            bubbles: true,
            detail: {
                project,
                cards: [{ name: 'Bear' }],
                title: 'Mana curve',
                label: '2',
                selection: { column: '2' }
            }
        }));
    }

    it('opens on selection and closes on clear, Escape, outside click, or resize', () => {
        expect(element.cardsPanel.classList.contains('open')).toBeFalse();

        selectCards();
        expect(element.cardsPanel.classList.contains('open')).toBeTrue();

        element.cardsPanel.clearButton.click();
        expect(element.cardsPanel.classList.contains('open')).toBeFalse();

        selectCards();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        expect(element.cardsPanel.classList.contains('open')).toBeFalse();

        selectCards();
        element.scrollRegion.click();
        expect(element.cardsPanel.classList.contains('open')).toBeFalse();

        selectCards();
        media.setMatches(false);
        expect(element.cardsPanel.classList.contains('open')).toBeFalse();

        selectCards();
        expect(element.cardsPanel.classList.contains('open')).toBeFalse();
    });

    it('defers refresh while its tab panel is inactive and refreshes on activate',
       async () => {
           const panel = document.createElement('sl-tab-panel');
           panel.active = false;
           const stats = document.createElement('cm-project-stats');
           panel.append(stats);
           document.body.append(panel);
           try {
               const update = spyOn(stats, 'updateActivePage').and.callThrough();
               stats.observeProject({ cards: [] });
               expect(update).not.toHaveBeenCalled();

               panel.active = true;
               const pending = stats.activate();
               expect(stats.loader.hidden).toBeFalse();
               await pending;
               expect(stats.loader.hidden).toBeTrue();
               expect(update).toHaveBeenCalledTimes(1);

               await stats.activate();
               expect(update).toHaveBeenCalledTimes(1);
           } finally {
               panel.remove();
           }
       });
});
