import FieldInteractor, { SETTINGS } from '../shared/testing/FieldInteractor.js';
import {
    createCard, createTestProject, deleteTestProject, eventually, flushCard,
    setCardFields
} from '../shared/testing/testUtils.js';
import { selectCards, selectedCards } from '../shared/testing/steps/cardList.js';
import { deleteSelectedCards } from '../shared/testing/steps/editMenu.js';
import { selectSettingsTab } from '../shared/testing/steps/settings.js';
import { clearStorage, openStorageSettings } from '../shared/testing/steps/storage.js';

const EMPTY_SELECTION = 'Select a chart row, column, or cell';
const SCRYFALL_API = 'https://api.scryfall.com';
const SCRYFALL_SETS = {
    data: [
        {
            code: 'tst', name: 'Test Set', set_type: 'expansion', digital: false,
            card_count: 2, released_at: '2020-01-10'
        },
        {
            code: 'ttst', name: 'Test Set Tokens', set_type: 'token', digital: false,
            card_count: 1, released_at: '2020-01-10'
        }
    ]
};
const CANON_MURDER_URL = 'https://scryfall.com/card/tst/1/canon-murder?utm_source=api';
const CANON_BEAR_URL = 'https://scryfall.com/card/tst/2/canon-bear?utm_source=api';
const SCRYFALL_CARDS = {
    has_more: false,
    data: [
        {
            layout: 'normal', rarity: 'common', name: 'Canon Murder',
            mana_cost: '{1}{B}{B}', type_line: 'Instant',
            oracle_text: 'Destroy target creature.',
            scryfall_uri: CANON_MURDER_URL
        },
        {
            layout: 'normal', rarity: 'common', name: 'Canon Bear',
            mana_cost: '{1}{G}', type_line: 'Creature — Bear',
            power: '2', toughness: '2',
            scryfall_uri: CANON_BEAR_URL
        }
    ]
};

function stubScryfall() {
    const fetchApplication = window.fetch.bind(window);
    const responses = new Map([
        [`${SCRYFALL_API}/sets`, SCRYFALL_SETS],
        [`${SCRYFALL_API}/cards/search`, SCRYFALL_CARDS]
    ]);
    return spyOn(window, 'fetch').and.callFake((input, ...args) => {
        const url = String(input).split('?')[0];
        if (!responses.has(url)) return fetchApplication(input, ...args);
        return Promise.resolve(Response.json(responses.get(url)));
    });
}

function workspaceTabs() {
    return document.querySelector('#workspace-tabs');
}

function statistics() {
    return document.querySelector('cm-project-stats');
}

function chart(report) {
    return statistics().querySelector(`cm-chart[report="${report}"]`);
}

async function openStatistics() {
    workspaceTabs().show('statistics');
    await eventually(() => statistics().checkVisibility()
        && chart('mana-curve').viewport?.firstElementChild);
    return statistics().cardsPanel;
}

async function addCard(fields) {
    await createCard();
    await setCardFields(fields);
    await flushCard();
    return selectedProjectCard;
}

async function setProjectIllustrator(name) {
    const settings = await cmTest.openSettings();
    await selectSettingsTab(settings, 'cm-magic-project-details');
    await new FieldInteractor('illustrator', { mode: SETTINGS }).setValue(name);
    await openStatistics();
}

describe('Statistics', () => {
    beforeEach(async () => {
        await createTestProject();
    });

    afterEach(async () => {
        await cmTest.closeSettings();
        workspaceTabs().show('cards');
        await deleteTestProject();
    });

    async function buildSet() {
        const cards = [];
        const set = [
            {
                name: '<b>Chosen card</b>', manaCost: '1W',
                superType: 'Artifact Creature'
            },
            { name: 'Twin', manaCost: 'UU', superType: 'Instant', rarity: 'rare' },
            { name: 'Twin', manaCost: '2RG', superType: 'Creature', rarity: 'uncommon' },
            { name: 'Island', superType: 'Basic Land', rarity: 'land' },
            { name: 'Relic', manaCost: '3', superType: 'Artifact' }
        ];
        for (const fields of set) cards.push(await addCard(fields));
        return cards;
    }

    function listedNames(panel) {
        return [...panel.list.children].map(item => item.textContent);
    }

    async function selectFromMatrix(panel) {
        const matrix = chart('color-rarity');
        await eventually(() => matrix.viewport.querySelector('tbody td'));
        matrix.viewport.querySelector('tbody td').click();
        expect(panel.source.textContent).toBe('Color × rarity');
        expect(panel.group.textContent).toBe('Cell: White × Common');
        expect(panel.summary.textContent).toBe('1 card');
        expect(panel.list.textContent).toBe('<b>Chosen card</b>');
        expect(panel.list.querySelector('b')).withContext('names are text')
            .toBeNull();
        matrix.viewport.querySelector('tfoot td:last-child').click();
        expect(panel.group.textContent).toBe('All cards');
        expect(listedNames(panel))
            .toEqual(['<b>Chosen card</b>', 'Twin', 'Twin', 'Relic']);
    }

    function selectWithKeyboard(panel) {
        const mark = chart('mana-curve').querySelector('circle[data-category-index="2"]');
        const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
        mark.dispatchEvent(enter);
        expect(panel.source.textContent).toBe('Mana curve by color');
        expect(panel.group.textContent).toBe('Cell: White × 2');
        panel.clearButton.click();
        expect(panel.list.children.length).toBe(0);
        expect(panel.emptyMessage.textContent).toContain(EMPTY_SELECTION);
    }

    async function openListedCard(panel, index, target) {
        chart('color-rarity').viewport.querySelector('tfoot td:last-child').click();
        panel.list.children[index].click();
        await document.querySelector('cm-card-list').flushSelection();
        await eventually(() => selectedProjectCard === target
            && activeEditorCard?.front.name === target.front.name
            && String(activeEditorCard.front.manaCost) === String(target.front.manaCost));
        expect(workspaceTabs().activeTab.panel).toBe('cards');
        expect(selectedCards()).toEqual([target]);
    }

    it('reviews a set and opens a card from a chart', async () => {
        const cards = await buildSet();
        const panel = await openStatistics();
        expect(panel.emptyMessage.textContent).toContain(EMPTY_SELECTION);
        await selectFromMatrix(panel);
        selectWithKeyboard(panel);
        await openListedCard(panel, 2, cards[2]);
    }, 30000);

    function missingCredits() {
        return chart('missing-art-credit').viewport
            .querySelector('[data-proportion-count]')?.textContent;
    }

    async function followProjectCredits() {
        await eventually(() => missingCredits() === '1 of 2');
        await setProjectIllustrator('Project artist');
        await eventually(() => missingCredits() === '0 of 2');
        await setProjectIllustrator('');
        await eventually(() => missingCredits() === '1 of 2');
    }

    async function followNewCards() {
        workspaceTabs().show('cards');
        await addCard({ name: 'Another', manaCost: 'G', superType: 'Creature' });
        await openStatistics();
        await eventually(() => missingCredits() === '2 of 3');
    }

    async function clearStaleSelection(panel) {
        chart('color-rarity').viewport.querySelector('tfoot td:last-child').click();
        expect(panel.list.children.length).toBe(3);
        workspaceTabs().show('cards');
        selectCards(activeProject.cards);
        await deleteSelectedCards();
        await openStatistics();
        expect(panel.emptyMessage.textContent).toContain(EMPTY_SELECTION);
        expect(panel.source.textContent).toBe('');
        expect(panel.clearButton.hidden).toBeTrue();
    }

    it('keeps statistics current as the set changes', async () => {
        await addCard({
            name: 'Credited', manaCost: 'W', superType: 'Creature',
            illustrator: 'Front artist'
        });
        await addCard({ name: 'Uncredited', manaCost: 'U', superType: 'Instant' });
        const panel = await openStatistics();
        await followProjectCredits();
        await followNewCards();
        await clearStaleSelection(panel);
    }, 30000);

    function pageButton(pageId) {
        const toggle = statistics().querySelector('.stats-page-toggle');
        return toggle.querySelector(`[data-page-id="${pageId}"]`);
    }

    function page(pageId) {
        return statistics().querySelector(`.stats-page > [data-page-id="${pageId}"]`);
    }

    async function showAsFan() {
        pageButton('as-fan').click();
        expect(page('as-fan').hidden).toBeFalse();
        expect(page('project').hidden).toBeTrue();
        expect(pageButton('as-fan').variant).toBe('primary');
        const creatures = chart('creature-as-fan');
        await eventually(() => creatures.data?.cardCount === 2);
        return creatures;
    }

    it('switches to as-fan statistics that follow the pack structure', async () => {
        await addCard({ name: 'Bear', manaCost: '1G', superType: 'Creature' });
        await addCard({ name: 'Wolf', manaCost: '2G', superType: 'Creature' });
        await openStatistics();
        const creatures = await showAsFan();
        expect(creatures.data.total).toBeCloseTo(10);
        activeProject.pack[0].count = 4;
        changed(activeProject, 'pack');
        await eventually(() => chart('creature-as-fan').data.total === 4);
        statistics().querySelector('cm-pack-scale sl-radio-button[value="6"]').click();
        await eventually(() => chart('creature-as-fan').data.total === 24);
        const scales = [...statistics().querySelectorAll('cm-pack-scale sl-radio-group')];
        expect(scales.map(scale => scale.value)).toEqual(['6', '6']);
        pageButton('project').click();
        expect(page('project').hidden).toBeFalse();
        expect(page('as-fan').hidden).toBeTrue();
    });

    describe('regressions', () => {
        it('shows only its own tooltip over chart marks', async () => {
            await addCard({ name: 'Bear', manaCost: '1W', superType: 'Creature' });
            await openStatistics();
            const curve = chart('mana-curve');
            for (const [type, tag] of [['bar', 'rect'], ['line', 'circle']]) {
                curve.querySelector(`[data-chart-type="${type}"]`).click();
                const selector = `g ${tag}[data-category-index="2"]`;
                const mark = await eventually(() => {
                    return curve.viewport.querySelector(selector);
                });
                const tooltip = curve.viewport.querySelector('.stats-chart-tooltip');
                const svg = curve.viewport.querySelector('svg');
                mark.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
                expect(tooltip.hidden).withContext(type).toBeFalse();
                expect(tooltip.textContent).toContain('Mana value 2');
                expect(svg.querySelector('title')).withContext('native tooltip')
                    .toBeNull();
                svg.dispatchEvent(new PointerEvent('pointerleave'));
                expect(tooltip.hidden).toBeTrue();
            }
        });

        it('selects legendary cards from a proportion cell', async () => {
            await addCard({
                name: 'Leader', manaCost: 'W', superType: 'Legendary Creature'
            });
            await addCard({ name: 'Follower', manaCost: 'W', superType: 'Creature' });
            const panel = await openStatistics();
            const proportion = chart('legendary-permanents');
            proportion.querySelector('[data-chart-view="color"]').click();
            await eventually(() => proportion.data.cardCount === 2
                && proportion.viewport.querySelector('tbody tr'));
            const cells = proportion.viewport.querySelectorAll('tbody tr td');
            for (const index of [0, 2]) {
                cells[index].click();
                expect(panel.group.textContent).toBe('Cell: White × Legendary');
                expect(listedNames(panel)).toEqual(['Leader']);
            }
            cells[1].click();
            expect(listedNames(panel)).toEqual(['Leader', 'Follower']);
        });
    });

    async function addCreature(name, size) {
        await addCard({ name, manaCost: '1G', superType: 'Creature' });
        await setCardFields({ power: size, toughness: size });
        await flushCard();
        return selectedProjectCard;
    }

    async function showPowerCurve() {
        pageButton('power').click();
        const curve = chart('power-curve');
        const points = await eventually(() => {
            const marks = curve.viewport?.querySelectorAll('.stats-scatter-point');
            return marks?.length === 3 && marks;
        });
        const tooltip = curve.viewport.querySelector('.stats-chart-tooltip');
        points[2].dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
        expect(tooltip.hidden).toBeFalse();
        expect(tooltip.textContent).toContain('Giant');
        expect(tooltip.textContent).toContain('Power 5 or more +1');
        return points;
    }

    function selectPowerColumn(panel) {
        const { viewport } = chart('power-curve');
        const regions = viewport.querySelectorAll('.stats-hit-region');
        const region = [...regions].find(item => (
            item.getAttribute('aria-label').endsWith(' 2')
        ));
        region.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(panel.source.textContent).toBe('Creature power curve');
        expect(listedNames(panel)).toEqual(['Bear', 'Cub', 'Giant']);
    }

    async function openPowerPoint(point, target) {
        point.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await eventually(() => selectedProjectCard === target);
        expect(workspaceTabs().activeTab.panel).toBe('cards');
    }

    it('scores creatures and their power outliers on the power page', async () => {
        const bear = await addCreature('Bear', '2');
        await addCreature('Cub', '2');
        await addCreature('Giant', '6');
        const panel = await openStatistics();
        try {
            const points = await showPowerCurve();
            const outliers = chart('power-outliers');
            await eventually(() => outliers.data?.rows.length === 1);
            expect(outliers.data.rows[0].label).toBe('Giant (mana value 2)');
            selectPowerColumn(panel);
            await openPowerPoint(points[0], bear);
        } finally {
            pageButton('project').click();
        }
    }, 30000);

    async function chooseCanonSet() {
        pageButton('compare').click();
        const picker = page('compare').querySelector('cm-canon-set-picker');
        await eventually(() => !picker.select.disabled);
        const options = [...picker.select.querySelectorAll('sl-option')];
        expect(options.map(option => option.textContent)).toEqual(['Test Set (TST)']);
        picker.select.value = 'tst';
        picker.select.dispatchEvent(new CustomEvent('sl-change', { bubbles: true }));
        const colors = chart('compare-colors');
        await eventually(() => colors.data?.rows.length === 2);
        expect(colors.data.rows.map(row => row.label)).toEqual(['Your set', 'Test Set']);
    }

    async function showCanonRemoval(panel) {
        const removal = chart('compare-removal');
        const bar = await eventually(() => removal.viewport.querySelector(
            'rect[aria-label^="Show cards: Test Set, Destroy"]'
        ));
        bar.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(panel.source.textContent).toBe('Removal per pack');
        expect(listedNames(panel)).toEqual(['Canon Murder']);
        panel.list.children[0].click();
        expect(activeGame.platform.openUrl).toHaveBeenCalledWith(CANON_MURDER_URL);
        expect(workspaceTabs().activeTab.panel).toBe('statistics');
    }

    async function clearCanonSetCache() {
        const { settings } = await openStorageSettings();
        expect(await clearStorage(settings, 'canon-sets')).toBe('Empty');
    }

    it('compares the set with a canon set downloaded from Scryfall', async () => {
        const scryfall = stubScryfall();
        spyOn(activeGame.platform, 'openUrl').and.resolveTo();
        await addCard({ name: 'Bear', manaCost: '1G', superType: 'Creature' });
        const panel = await openStatistics();
        try {
            await chooseCanonSet();
            await showCanonRemoval(panel);
            expect(scryfall.calls.allArgs().map(([url]) => String(url)))
                .toContain(`${SCRYFALL_API}/cards/search?q=e%3Atst+is%3Abooster+`
                    + '-t%3Abasic+-is%3Adigital&unique=cards&order=set');
            await clearCanonSetCache();
        } finally {
            pageButton('project').click();
            await activeGame.config.set('compareCanonSet', null);
        }
    }, 30000);
});
