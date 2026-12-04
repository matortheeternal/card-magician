import { selectSettingsTab } from '../shared/testing/steps/settings.js';
import {
    createTestProject, deleteTestProject, eventually
} from '../shared/testing/testUtils.js';

const SETTINGS_ID = 'cm-custom-mana-symbol-settings';
const GENERATED_ART = 'data:image/svg+xml;base64,';

function typeInto(editor, fieldId, value) {
    const input = editor.querySelector(`form-field[field-id="${fieldId}"] sl-input`);
    input.value = value;
    input.dispatchEvent(new CustomEvent('sl-input', { bubbles: true }));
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
    await cmTest.click(dropdown.querySelector('sl-button'));
    await eventually(() => dropdown.open);
    await cmTest.click(dropdown.querySelector(`sl-menu-item[value="${kind}"]`));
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

describe('Custom mana symbols', () => {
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
        const colored = await addSymbol(settings, 'color');
        const typed = await addSymbol(settings, 'manaType');
        const nonMana = await addSymbol(settings, 'nonMana');
        expect(colored.tagName).toBe('CM-EDIT-COLORED-MANA-SYMBOL');
        expect(colored.querySelector('form-field[field-id="color"]')).not.toBeNull();
        expect(typed.tagName).toBe('CM-EDIT-TYPED-MANA-SYMBOL');
        expect(nonMana.tagName).toBe('CM-EDIT-NON-MANA-SYMBOL');
        expect(nonMana.querySelector('form-field[field-id="image"]')).not.toBeNull();
        expect([colored, typed, nonMana].map(editor => editor.symbol.name))
            .toEqual(['Color', 'Type', 'Symbol']);
        expect(errorOf(colored).textContent).toContain('single character');
        const symbolInput = colored.querySelector('[field-id="symbol"] sl-input');
        expect(symbolInput.maxlength).toBe(1);
    });

    it('registers symbols as they are edited and reports conflicts', async () => {
        const orange = await addSymbol(settings, 'color');
        await setSymbol(orange, 'O');
        await eventually(() => errorOf(orange).hidden);
        expect(parseTypes('{O}')).toEqual(['coloredMana']);
        const availability = settings.querySelector('.symbol-availability');
        await eventually(() => !/\bO\b/.test(availability.textContent));
        expect(availability.textContent).toContain('Available letters');
        expect(settings.querySelectorAll('.symbol-availability').length).toBe(1);
        expect(activeGame.ManaScribe.ManaCost.parse('{1}{O}').colors).toEqual(['O']);

        const duplicate = await addSymbol(settings, 'manaType');
        await setSymbol(duplicate, 'O');
        await eventually(() => errorOf(duplicate).textContent.includes('already in use'));

        await cmTest.click(deleteButton(orange));
        await eventually(() => errorOf(duplicate).hidden);
        expect(parseTypes('{O}')).toEqual(['typedMana']);
    });

    it('previews generated single and hybrid symbols', async () => {
        const orange = await addSymbol(settings, 'color');
        await setSymbol(orange, 'O');
        const preview = orange.querySelector('.symbol-preview');
        await eventually(() => preview.querySelector('abbr.sym'));
        expect(preview.hidden).toBeFalse();
        expect(preview.textContent).toContain('Symbol Preview');
        const symbols = [...preview.querySelectorAll('.preview-symbols abbr.sym')];
        expect(symbols.length).toBeGreaterThan(1);
        const isGenerated = symbol =>
            symbol.style.backgroundImage.includes(GENERATED_ART);
        expect(symbols.every(isGenerated)).toBeTrue();
        expect(symbols.some(symbol => symbol.classList.contains('oversized'))).toBeTrue();
    });
});
