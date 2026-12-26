import { selectSettingsTab } from '../shared/testing/steps/settings.js';
import {
    createTestProject, deleteTestProject, eventually
} from '../shared/testing/testUtils.js';

const SETTINGS_ID = 'cm-custom-symbol-settings';

function typeInto(editor, fieldId, value) {
    const input = editor.querySelector(`form-field[field-id="${fieldId}"] ltc-input`);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
}

function errorOf(editor) {
    return editor.querySelector('.registration-error');
}

function deleteButton(editor) {
    return editor.querySelector('[data-click-action="deleteSymbol"]');
}

function editorsIn(settings) {
    return [...settings.querySelector('.items-container').children];
}

async function addSymbol(settings, kind) {
    const count = editorsIn(settings).length;
    const dropdown = settings.querySelector('.add-symbol');
    await cmTest.click(dropdown.querySelector('ltc-button'));
    await eventually(() => dropdown.open);
    await cmTest.click(dropdown.querySelector(`ltc-menu-item[value="${kind}"]`));
    const editor = await eventually(() => editorsIn(settings)[count]);
    await eventually(() => !errorOf(editor).hidden);
    return editor;
}

async function setSymbol(editor, value) {
    typeInto(editor, 'symbol', value);
    await eventually(() => editor.symbol.symbol === value);
}

function parseTypes(text) {
    return activeGame.symbols.parseSymbols(text, false).map(symbol => symbol.type);
}

describe('Custom symbols', () => {
    let settings;

    beforeEach(async () => {
        spyOn(dialog, 'confirm').and.resolveTo(true);
        await createTestProject();
        const workspace = await cmTest.openSettings();
        settings = await selectSettingsTab(workspace, SETTINGS_ID);
    });

    afterEach(async () => {
        for (const editor of editorsIn(settings))
            await cmTest.click(deleteButton(editor));
        await eventually(() => !editorsIn(settings).length);
        await cmTest.closeSettings();
        await deleteTestProject();
    });

    it('adds each kind from the menu with its own editor', async () => {
        const menuItems = settings.querySelectorAll('.add-symbol ltc-menu-item');
        expect([...menuItems].map(item => item.value)).toEqual(['manaType', 'nonMana']);
        const typed = await addSymbol(settings, 'manaType');
        const nonMana = await addSymbol(settings, 'nonMana');
        expect(typed.tagName).toBe('CM-EDIT-TYPED-MANA-SYMBOL');
        expect(nonMana.tagName).toBe('CM-EDIT-NON-MANA-SYMBOL');
        expect(nonMana.querySelector('form-field[field-id="image"]')).not.toBeNull();
        expect([typed, nonMana].map(editor => editor.symbol.name))
            .toEqual(['Type', 'Symbol']);
        expect(errorOf(typed).textContent).toContain('single character');
        const symbolInput = typed.querySelector('[field-id="symbol"] ltc-input');
        expect(symbolInput.control.maxLength).toBe(1);
    });

    it('registers symbols as they are edited and reports conflicts', async () => {
        const ochre = await addSymbol(settings, 'manaType');
        await setSymbol(ochre, 'O');
        await eventually(() => errorOf(ochre).hidden);
        expect(parseTypes('{O}')).toEqual(['typedMana']);
        const availability = settings.querySelector('.symbol-availability');
        await eventually(() => !/\bO\b/.test(availability.textContent));
        expect(availability.textContent).toContain('Available letters');
        expect(settings.querySelectorAll('.symbol-availability').length).toBe(1);

        const duplicate = await addSymbol(settings, 'nonMana');
        await setSymbol(duplicate, 'O');
        await eventually(() => errorOf(duplicate).textContent.includes('already in use'));

        await cmTest.click(deleteButton(ochre));
        await eventually(() => errorOf(duplicate).hidden);
        expect(parseTypes('{O}')).toEqual(['nonMana']);
    });
});
