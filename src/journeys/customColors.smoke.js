import { selectSettingsTab } from '../shared/testing/steps/settings.js';
import {
    createTestProject, deleteTestProject, eventually
} from '../shared/testing/testUtils.js';

const SETTINGS_ID = 'cm-custom-color-settings';
const GENERATED_ART = 'data:image/svg+xml;base64,';
const TEST_CARDSKIN = {
    id: 'smoke/silver',
    name: 'Smoke Silver',
    gameId: 'magic',
    metadata: { colors: { i: { name: 'Silver', color: '#9c92b3' } } },
    pie: () => null
};

function typeInto(editor, fieldId, value) {
    const input = editor.querySelector(`form-field[field-id="${fieldId}"] sl-input`);
    input.value = value;
    input.dispatchEvent(new CustomEvent('sl-input', { bubbles: true }));
}

function errorOf(editor) {
    return editor.querySelector('.registration-error');
}

function editorsIn(settings) {
    return [...settings.querySelector('.items-container').children];
}

function parseTypes(text) {
    return activeGame.symbols.parseSymbols(text, false).map(symbol => symbol.type);
}

async function addColor(settings) {
    const count = editorsIn(settings).length;
    await cmTest.click(settings.querySelector('[data-click-action="addColor"]'));
    const editor = await eventually(() => editorsIn(settings)[count]);
    await eventually(() => !errorOf(editor).hidden);
    return editor;
}

async function setSymbol(editor, value) {
    typeInto(editor, 'symbol', value);
    await eventually(() => editor.symbol.symbol === value);
}

async function toggle(settings, index) {
    const editor = editorsIn(settings)[index];
    await cmTest.click(editor.querySelector('header sl-switch'));
    return eventually(() => editorsIn(settings)[index] !== editor
        && editorsIn(settings)[index]);
}

describe('Custom colors', () => {
    let settings;

    beforeEach(async () => {
        spyOn(dialog, 'confirm').and.resolveTo(true);
        spyOnProperty(activeGame, 'cardskins', 'get').and.returnValue([TEST_CARDSKIN]);
        await createTestProject();
        const workspace = await cmTest.openSettings();
        settings = await selectSettingsTab(workspace, SETTINGS_ID);
    });

    afterEach(async () => {
        await cmTest.closeSettings();
        await deleteTestProject();
    });

    it('lists cardskin colors as disabled until enabled for the project', async () => {
        const [silver] = editorsIn(settings);
        expect(silver.querySelector('header').textContent).toContain('Smoke Silver');
        expect(silver.querySelector('sl-switch').checked).toBeFalse();
        expect(silver.querySelector('form-field')).toBeNull();
        expect(activeGame.customColorManager.collection).toEqual([]);

        const enabled = await toggle(settings, 0);
        await eventually(() => parseTypes('{I}')[0] === 'coloredMana');
        const fieldIds = [...enabled.querySelectorAll('form-field')]
            .map(field => field.getAttribute('field-id'));
        expect(fieldIds).toEqual(['symbol', 'checkColorPie']);
        expect(enabled.symbol).toEqual(jasmine.objectContaining({
            name: 'Silver', symbol: 'I', enabled: true, checkColorPie: false,
            cardskin: { id: 'smoke/silver', color: 'i' }
        }));
        expect(enabled.symbol.color).toBeUndefined();

        await toggle(settings, 0);
        await eventually(() => !parseTypes('{I}').length);
        expect(activeGame.customColorManager.collection[0].enabled).toBeFalse();
    });

    it('adds project colors that register as they are edited', async () => {
        const orange = await addColor(settings);
        expect(errorOf(orange).textContent).toContain('single character');
        expect(orange.querySelector('cm-compact-image-field')).not.toBeNull();
        expect(orange.querySelector('cm-switch-field')).not.toBeNull();
        expect(orange.querySelector('[data-click-action="deleteSymbol"]')).not.toBeNull();
        await setSymbol(orange, 'O');
        await eventually(() => errorOf(orange).hidden);
        expect(activeGame.ManaScribe.ManaCost.parse('{1}{O}').colors).toEqual(['O']);

        await setSymbol(orange, 'M');
        await eventually(() => errorOf(orange).textContent.includes('multicolor'));

        await cmTest.click(orange.querySelector('[data-click-action="deleteSymbol"]'));
        await eventually(() => editorsIn(settings).length === 1);
        expect(activeGame.customColorManager.collection).toEqual([]);
    });

    it('previews generated single and hybrid symbols', async () => {
        const orange = await addColor(settings);
        await setSymbol(orange, 'O');
        const preview = orange.querySelector('.symbol-preview');
        await eventually(() => preview.querySelector('abbr.sym'));
        expect(preview.hidden).toBeFalse();
        const symbols = [...preview.querySelectorAll('.preview-symbols abbr.sym')];
        expect(symbols.length).toBeGreaterThan(1);
        const isGenerated = symbol =>
            symbol.style.backgroundImage.includes(GENERATED_ART);
        expect(symbols.every(isGenerated)).toBeTrue();
        expect(symbols.some(symbol => symbol.classList.contains('oversized'))).toBeTrue();
    });
});
