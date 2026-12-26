import { closeModal, getActiveModal, openModal } from '../ui/modals/modalManager.js';
import {
    createCard, createTestProject, deleteTestProject, flushCard, setCardFields
} from '../shared/testing/testUtils.js';
import platform from '../shared/platformAdapter.js';
import { getScripts, loadScripts } from '../domain/scripts/scriptManager.js';
import { readCardData } from '../shared/testing/steps/disk.js';
import { filterCards, redo, undo } from '../shared/testing/steps/editMenu.js';

const MAIN = 'magic/M15/Main';
const EMBLEM = 'magic/M20/Emblem';
const CLASSIC = 'magic/Classic/Main';

async function addCard(name, template) {
    await createCard();
    await setCardFields({
        name, superType: 'Legendary Creature', subType: 'Human Wizard'
    });
    await flushCard();
    const card = selectedProjectCard;
    card.front.template = template;
    await card.save();
    return card;
}

function openBulkEdit() {
    openModal('cm-bulk-edit-modal');
    return getActiveModal();
}

function setField(panel, id, value) {
    panel.querySelector(`form-field[field-id="${id}"]`).fieldElement.applyChange(value);
}

async function preview(panel) {
    await cmTest.click(panel.primaryButton);
    await cmTest.eventually(() => !panel.busy);
    expect(panel.primaryButton.disabled)
        .withContext(panel.status.textContent).toBeFalse();
    expect(panel.form.hidden).toBeTrue();
    expect(panel.review.hidden).toBeFalse();
    expect(panel.primaryButton.textContent).toBe('Apply changes');
    return [...panel.results.children].map(row => row.textContent);
}

async function apply(panel) {
    await cmTest.click(panel.primaryButton);
    await cmTest.eventually(() => !panel.busy);
    expect(panel.status.textContent).toMatch(/^Updated /);
}

async function nameScript(modal, action, name) {
    const shown = new Promise(resolve => {
        document.addEventListener('ltc-after-show', resolve, { once: true });
    });
    await cmTest.click(modal.querySelector(`[data-click-action="${action}"]`));
    const { target: prompt } = await shown;
    prompt.querySelector('ltc-input').value = name;
    await cmTest.click(prompt.querySelector('ltc-button[color="primary"]'));
    await cmTest.eventually(() => !modal.busy);
}

describe('Bulk edit', () => {
    beforeEach(createTestProject);
    afterEach(async () => {
        if (getActiveModal()) closeModal();
        await deleteTestProject();
    });

    it('previews template changes and restores every card with one undo', async () => {
        const first = await addCard('First', MAIN);
        const second = await addCard('Second', EMBLEM);
        const panel = openBulkEdit();
        setField(panel, 'scope', 'all');
        setField(panel, 'template', CLASSIC);
        expect(await preview(panel)).toEqual(['First', 'Second']);
        await apply(panel);
        expect((await readCardData(first)).front.template).toBe(CLASSIC);
        expect((await readCardData(second)).front.template).toBe(CLASSIC);
        closeModal();

        await setCardFields({ name: 'Renamed second' });
        await flushCard();
        await undo();
        await undo();
        expect((await readCardData(first)).front.template).toBe(MAIN);
        expect((await readCardData(second)).front.template).toBe(EMBLEM);
        await redo();
        expect((await readCardData(second)).front.template).toBe(CLASSIC);
    });

    it('skips unsupported options and removes newly added values on undo', async () => {
        const eligible = await addCard('Eligible', MAIN);
        const skipped = await addCard('Skipped', CLASSIC);
        delete eligible.front.crownStyle;
        delete skipped.front.crownStyle;
        await skipped.save();
        const panel = openBulkEdit();
        setField(panel, 'scope', 'all');
        setField(panel, 'action', 'option');
        setField(panel, 'option', 'crownStyle');
        setField(panel, 'value', 'disabled');
        expect(await preview(panel)).toEqual(['Eligible']);
        await apply(panel);
        expect((await readCardData(eligible)).front.crownStyle).toBe('disabled');
        expect((await readCardData(skipped)).front.crownStyle).toBeUndefined();
        closeModal();
        await undo();
        expect((await readCardData(eligible)).front.crownStyle).toBeUndefined();
    });

    it('edits types, tags, and notes in the filtered list', async () => {
        const first = await addCard('Keep', MAIN);
        const second = await addCard('Skip', MAIN);
        first.notes = 'Notes to clear';
        second.notes = 'Notes to retain';
        await first.save();
        await second.save();

        await filterCards('Keep');
        const panel = openBulkEdit();
        setField(panel, 'scope', 'shown');
        setField(panel, 'action', 'addTag');
        setField(panel, 'tag', 'review');
        expect(await preview(panel)).toEqual(['Keep']);
        await apply(panel);
        expect(first.tags).toContain('review');
        expect(second.tags).not.toContain('review');

        setField(panel, 'action', 'clearTags');
        await preview(panel);
        await apply(panel);
        expect(first.tags).toEqual([]);

        setField(panel, 'action', 'clearNotes');
        const faceControl = panel.rows.firstElementChild.faceControl;
        expect(getComputedStyle(faceControl).display).toBe('none');
        await preview(panel);
        await apply(panel);
        expect(first.notes).toBe('');
        expect(second.notes).toBe('Notes to retain');

        setField(panel, 'action', 'findReplace');
        expect(getComputedStyle(faceControl).display).not.toBe('none');
        setField(panel, 'targetField', 'subType');
        setField(panel, 'findText', 'Wizard');
        await preview(panel);
        await apply(panel);
        closeModal();
        await filterCards('');
        expect((await readCardData(first)).front.subType).toBe('Human');
        expect((await readCardData(second)).front.subType).toBe('Human Wizard');
        await undo();
        expect(first.front.subType).toBe('Human Wizard');
    });

    it('restores every attempted save if an apply fails partway through', async () => {
        const first = await addCard('First', MAIN);
        const second = await addCard('Second', MAIN);
        const originalSave = CardMagicianCard.prototype.save;
        spyOn(CardMagicianCard.prototype, 'save').and.callFake(async function(...args) {
            await originalSave.apply(this, args);
            if (this === second && second.front.template === CLASSIC)
                throw new Error('Simulated save error');
        });

        const panel = openBulkEdit();
        setField(panel, 'scope', 'all');
        setField(panel, 'template', CLASSIC);
        await preview(panel);
        await cmTest.click(panel.primaryButton);
        await cmTest.eventually(() => !panel.busy);
        expect(panel.status.textContent).toContain('Simulated save error');
        expect((await readCardData(first)).front.template).toBe(MAIN);
        expect((await readCardData(second)).front.template).toBe(MAIN);
    });

    it('reviews ordered action rows and undoes them together', async () => {
        const card = await addCard('Multi-edit', CLASSIC);
        const modal = openBulkEdit();
        setField(modal, 'scope', 'all');
        setField(modal, 'template', MAIN);
        await cmTest.click(modal.addButton);
        const option = modal.rows.lastElementChild;
        setField(option, 'action', 'option');
        setField(option, 'option', 'crownStyle');
        setField(option, 'value', 'disabled');
        await cmTest.click(modal.addButton);
        await cmTest.click(modal.rows.lastElementChild.removeButton);
        expect(modal.rows.childElementCount).toBe(2);

        const primary = modal.primaryButton;
        expect(getComputedStyle(modal.backButton).display).toBe('none');
        expect(await preview(modal)).toEqual(['Multi-edit']);
        expect(getComputedStyle(modal.backButton).display).not.toBe('none');
        await cmTest.click(modal.backButton);
        expect(getComputedStyle(modal.backButton).display).toBe('none');
        expect(modal.form.hidden).toBeFalse();
        expect(modal.review.hidden).toBeTrue();
        expect(modal.primaryButton).toBe(primary);
        expect(option.edit.value).toBe('disabled');
        await preview(modal);
        await apply(modal);
        expect((await readCardData(card)).front.template).toBe(MAIN);
        expect((await readCardData(card)).front.crownStyle).toBe('disabled');
        closeModal();
        await undo();
        expect((await readCardData(card)).front.template).toBe(CLASSIC);
        expect((await readCardData(card)).front.crownStyle).not.toBe('disabled');
    });

    it('replaces every literal rules-text match on both faces in one edit', async () => {
        await addCard('Unchanged', MAIN);
        const card = await addCard('Find target', MAIN);
        const frontText = 'Draw (one).\nDraw (one).';
        const backText = 'Draw (one). draw (one).';
        card.front.rulesText = frontText;
        card.back = { template: MAIN, rulesText: backText, name: 'Back face' };
        await card.save();

        const modal = openBulkEdit();
        setField(modal, 'scope', 'all');
        setField(modal, 'action', 'findReplace');
        setField(modal, 'targetField', 'rulesText');
        setField(modal, 'face', 'both');
        setField(modal, 'findText', 'Draw (one)');
        setField(modal, 'replaceText', 'Draw $& card');
        expect(await preview(modal)).toEqual([card.name]);
        await apply(modal);
        const updated = await readCardData(card);
        expect(updated.front.rulesText).toBe('Draw $& card.\nDraw $& card.');
        expect(updated.back.rulesText).toBe('Draw $& card. draw (one).');
        closeModal();
        await undo();
        const restored = await readCardData(card);
        expect(restored.front.rulesText).toBe(frontText);
        expect(restored.back.rulesText).toBe(backText);
    });

    it('finds and replaces part of a card name', async () => {
        const card = await addCard('Find target', MAIN);
        const modal = openBulkEdit();
        setField(modal, 'scope', 'all');
        setField(modal, 'action', 'findReplace');
        setField(modal, 'targetField', 'name');
        setField(modal, 'findText', 'target');
        setField(modal, 'replaceText', 'result');
        expect(await preview(modal)).toEqual(['Find target']);
        await apply(modal);
        expect((await readCardData(card)).front.name).toBe('Find result');
        closeModal();
        await undo();
        expect((await readCardData(card)).front.name).toBe('Find target');
    });

    it('wraps action parameters inside a narrow modal', async () => {
        await addCard('Layout target', MAIN);
        const modal = openBulkEdit();
        setField(modal, 'action', 'findReplace');
        const row = modal.rows.firstElementChild;
        const fields = [...row.querySelectorAll('form-field')];
        const [action, face, target] = fields.map(field => field.getBoundingClientRect());
        expect(face.top).toBe(action.top);
        expect(target.top).toBeGreaterThan(face.bottom);
        modal.style.width = '360px';
        const rects = fields.map(field => field.getBoundingClientRect());
        const bounds = row.getBoundingClientRect();
        expect(rects.at(-1).top).toBeGreaterThan(rects[0].top);
        for (const rect of rects) expect(rect.right).toBeLessThanOrEqual(bounds.right);
    });

    it('creates, renames, saves, and runs a script in Automate', async () => {
        const card = await addCard('Script target', MAIN);
        openModal('cm-automate-modal');
        const modal = getActiveModal();
        expect(modal.renameButton.disabled).toBeTrue();
        const warning = modal.querySelector('.script-warning');
        expect(warning.textContent.trim())
            .toBe('This is an advanced feature. Use at your own risk.');
        const bodyWidth = warning.parentElement.getBoundingClientRect().width;
        expect(warning.getBoundingClientRect().width).toBe(bodyWidth);
        await nameScript(modal, 'newScript', 'Bulk edit smoke test');
        const shown = new Promise(resolve => {
            document.addEventListener('ltc-after-show', resolve, { once: true });
        });
        await cmTest.click(modal.runButton);
        const { target: alert } = await shown;
        expect(alert.textContent).toContain('Enter a script to run.');
        await cmTest.click(alert.querySelector('ltc-button[data-slot="footer"]'));
        await cmTest.eventually(() => !modal.busy);
        const folder = await platform.getJoinedPath(appEnvironment.paths.data, 'scripts');
        const oldPath = await platform.getJoinedPath(folder, 'Bulk edit smoke test.js');
        const draft = 'card.notes = "Autosaved draft";';
        setField(modal, 'source', draft);
        await cmTest.eventually(async () => await platform.readFile(oldPath) === draft);
        setField(modal, 'source', 'card.notes = "Edited by script";');
        await nameScript(modal, 'renameScript', 'Bulk edit renamed');
        expect(await platform.checkFileExists(oldPath)).toBeFalse();
        await loadScripts();
        expect(getScripts().find(script => script.id === 'Bulk edit renamed.js')?.source)
            .toContain('card.notes');
        setField(modal, 'scope', 'all');
        await cmTest.click(modal.runButton);
        await cmTest.eventually(() => !modal.busy);
        expect(modal.querySelector('[role="status"]')).toBeNull();
        expect((await readCardData(card)).notes).toBe('Edited by script');

        const finalDraft = 'card.notes = "Save on close";';
        setField(modal, 'source', finalDraft);
        await modal.close();
        expect(getActiveModal()).toBeNull();
        const renamedPath = await platform.getJoinedPath(folder, 'Bulk edit renamed.js');
        expect(await platform.readFile(renamedPath)).toBe(finalDraft);
    });
});
