import * as history from '../ui/systems/historySystem.js';
import { getActiveModal } from '../ui/modals/modalManager.js';
import platform from '../shared/platformAdapter.js';
import { getGameTemplates } from '../domain/template/templateRegistry.js';
import FieldInteractor from '../shared/testing/FieldInteractor.js';
import ImageCrop from '../domain/card/ImageCrop.js';
import ImageFieldValue from '../domain/card/ImageFieldValue.js';
import CardFaceModel from '../domain/card/CardFaceModel.js';
import {
    createCard, createTestProject, deleteTestProject, eventually, flushCard,
    setCardFields, templateChange, toggleFace
} from '../shared/testing/testUtils.js';
import { loadImageFixture } from '../shared/testing/steps/fixtures.js';
import {
    expectFileContent, expectFilesExist, expectFilesRemoved, readCardData
} from '../shared/testing/steps/disk.js';
import {
    addNamedCard, dropImages, selectCard, selectCards, selectedCards, sortCardsBy,
    visibleCards
} from '../shared/testing/steps/cardList.js';
import {
    deleteSelectedCards, filterCards, redo, undo
} from '../shared/testing/steps/editMenu.js';
import { reopenProject } from '../shared/testing/steps/projects.js';
import { selectSettingsTab } from '../shared/testing/steps/settings.js';

function deferred() {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return { promise, resolve };
}

describe('Undo and redo', () => {
    let art, otherArt;

    beforeAll(async () => {
        art = await loadImageFixture('art.jpg');
        otherArt = await loadImageFixture('art2.jpg');
    });

    beforeEach(async () => {
        await createTestProject();
        await history.reset();
    });

    afterEach(async () => {
        await flushCard();
        await history.reset();
        await deleteTestProject();
    });

    function artField() {
        return new FieldInteractor('artImage', { faceKey: 'front' });
    }

    async function savedName(card) {
        return (await readCardData(card)).front.name;
    }

    async function addAndUndoFirstCard() {
        const card = await createCard();
        const path = card.files.get('data');
        await undo();
        expect(activeProject.cards).toEqual([]);
        expect(selectedProjectCard).toBeNull();
        expect(activeEditorCard).toBeNull();
        expect(selectedCards()).toEqual([]);
        await expectFilesRemoved([path]);
        await redo();
        expect(activeProject.cards).toEqual([card]);
        expect(selectedProjectCard).toBe(card);
        expect(selectedCards()).toEqual([card]);
        await expectFilesExist([card.files.get('data')]);
        return card;
    }

    async function replayEditsAcrossCreation(first) {
        await setCardFields({ name: 'Created and edited' });
        await flushCard();
        const second = await createCard();
        await undo();
        expect(activeProject.cards).toEqual([first]);
        expect(selectedProjectCard).toBe(first);
        await undo();
        await undo();
        expect(activeProject.cards).toEqual([]);
        await redo();
        await redo();
        await redo();
        expect(activeProject.cards).toEqual([first, second]);
        expect(selectedProjectCard).toBe(second);
        expect(first.front.name).toBe('Created and edited');
    }

    async function dropImagesAsOneStep() {
        const before = [...activeProject.cards];
        await dropImages([art, art]);
        const dropped = activeProject.cards.slice(before.length);
        expect(dropped.length).toBe(2);
        for (const card of dropped)
            expect((await readCardData(card)).front.template).toBe('magic/M15/Main');
        await undo();
        expect(activeProject.cards).toEqual(before);
        await redo();
        expect(activeProject.cards).toEqual([...before, ...dropped]);
        for (const card of dropped)
            await expectFileContent(card.files.get('front.artImage'), art);
    }

    async function dropWhileFiltered() {
        const kept = await addNamedCard('Keep');
        await filterCards('Keep');
        await dropImages([art]);
        expect(visibleCards()).toEqual([kept]);
        expect(selectedCards()).toEqual([kept]);
        expect(selectedProjectCard).toBe(kept);
        await undo();
        expect(selectedProjectCard).toBe(kept);
        await filterCards('');
    }

    it('undoes and redoes adding cards', async () => {
        const first = await addAndUndoFirstCard();
        await replayEditsAcrossCreation(first);
        await dropImagesAsOneStep();
        await dropWhileFiltered();
    }, 30000);

    async function deleteInProjectOrder([first, middle, last]) {
        selectCards([first, last]);
        await deleteSelectedCards();
        expect(activeProject.cards).toEqual([middle]);
        await undo();
        expect(activeProject.cards).toEqual([first, middle, last]);
        expect(selectedCards()).toEqual([last]);
        expect(selectedProjectCard).toBe(last);
        await redo();
        expect(activeProject.cards).toEqual([middle]);
        await undo();
    }

    async function deleteEverything(cards) {
        selectCards(cards);
        await deleteSelectedCards();
        expect(activeProject.cards).toEqual([]);
        expect(activeEditorCard).toBeNull();
        await undo();
        expect(activeProject.cards).toEqual(cards);
    }

    async function deleteFromSortedFilteredList([zebra, ant, zebraTwo]) {
        const unsort = sortCardsBy('name');
        await filterCards('Zebra');
        selectCards([zebra, zebraTwo]);
        await deleteSelectedCards();
        expect(activeProject.cards).toEqual([ant]);
        await undo();
        expect(activeProject.cards).toEqual([zebra, ant, zebraTwo]);
        expect(selectedCards()).toEqual([zebraTwo]);
        await filterCards('');
        unsort();
    }

    async function undoEditsOfRestoredCard(card) {
        await selectCard(card);
        await setCardFields({ name: 'After edit' });
        await flushCard();
        selectCards([card]);
        await deleteSelectedCards();
        await undo();
        expect(activeEditorCard.front.name).toBe('After edit');
        await undo();
        expect(activeEditorCard.front.name).toBe('Zebra');
    }

    it('undoes and redoes deleting cards', async () => {
        const cards = [
            await addNamedCard('Zebra'), await addNamedCard('Ant'),
            await addNamedCard('Zebra two')
        ];
        await deleteInProjectOrder(cards);
        await deleteEverything(cards);
        await deleteFromSortedFilteredList(cards);
        await undoEditsOfRestoredCard(cards[0]);
    }, 30000);

    async function undoRenameOnDisk(card) {
        await setCardFields({ name: 'Pending name' });
        await undo();
        await flushCard();
        expect(card.front.name).toBe('History card');
        expect(await savedName(card)).toBe('History card');
        await setCardFields({ name: 'Renamed card' });
        await flushCard();
        await undo();
        expect(card.front.name).toBe('History card');
        expect(await savedName(card)).toBe('History card');
        await redo();
        expect(activeEditorCard.front.name).toBe('Renamed card');
        expect(await savedName(card)).toBe('Renamed card');
    }

    async function undoAfterSwitchingAway(card) {
        const other = await createCard();
        await selectCard(card);
        await setCardFields({ name: 'Edited first' });
        await flushCard();
        const originalEditor = activeEditorCard;
        await selectCard(other);
        await selectCard(card);
        expect(activeEditorCard).not.toBe(originalEditor);
        await undo();
        expect(activeEditorCard.front.name).toBe('Renamed card');
        await redo();
        expect(activeEditorCard.front.name).toBe('Edited first');
    }

    async function undoBackFaceEdit() {
        await toggleFace('back');
        await flushCard();
        const before = activeEditorCard.back.name;
        await setCardFields({ name: 'Back edit' }, { faceKey: 'back' });
        await flushCard();
        await undo();
        expect(activeEditorCard.back.name).toBe(before);
        expect(activeEditorCard.front.name).toBe('Edited first');
        await redo();
        expect(activeEditorCard.back.name).toBe('Back edit');
        await toggleFace('front');
    }

    async function undoOptionalFieldsAndGroups() {
        await setCardFields({ flavorText: 'Remember this text' });
        await flushCard();
        await history.reset();
        new FieldInteractor('flavorText', { faceKey: 'front' }).remove();
        await flushCard();
        await undo();
        expect(activeEditorCard.front.flavorText).toBe('Remember this text');
        await redo();
        expect(activeEditorCard.front.flavorText).toBeNull();

        const group = document.querySelector(
            'cm-face-form[data-face-id="front"] form-group[optional][show]'
        );
        const shown = group.model[group.showKey];
        group.toggleShow(!shown);
        await flushCard();
        await undo();
        expect(group.model[group.showKey]).toBe(shown);
        await redo();
        expect(group.model[group.showKey]).toBe(!shown);
    }

    it('undoes and redoes field edits', async () => {
        const card = await addNamedCard('History card');
        await history.reset();
        await undoRenameOnDisk(card);
        await undoAfterSwitchingAway(card);
        await undoBackFaceEdit();
        await undoOptionalFieldsAndGroups();
    }, 30000);

    async function undoClearingUploadedImage(card) {
        await setCardFields({ artImage: art });
        await flushCard();
        await history.reset();
        artField().clear();
        await flushCard();
        await undo();
        await expectFileContent(card.files.get('front.artImage'), art);
        expect(typeof activeEditorCard.front.artImage.clone).toBe('function');
        await redo();
        expect(activeEditorCard.front.artImage.imageUrl).toBeFalsy();
        await undo();
    }

    async function undoCrops() {
        const field = artField();
        const before = field.value.crop.clone();
        const ValueClass = field.value.constructor;
        field.fieldElement.applyArtEdit({ crop: new ImageCrop(100, 120, 3, 4) });
        await flushCard();
        await undo();
        expect({ ...field.value.crop }).toEqual({ ...before });
        expect(field.value.constructor).toBe(ValueClass);
        field.value.crop.xOffset = 99;
        await redo();
        expect({ ...field.value.crop }).toEqual({ ...new ImageCrop(100, 120, 3, 4) });
        await undo();
        expect({ ...field.value.crop }).toEqual({ ...before });
    }

    async function reopenAtFirstCard() {
        await flushCard();
        await activeProject.save();
        const [card] = (await reopenProject()).cards;
        await selectCard(card);
        return card;
    }

    async function undoReplacingThenClearing(card) {
        await artField().setValue(otherArt);
        await flushCard();
        artField().clear();
        await flushCard();
        await undo();
        await expectFileContent(card.files.get('front.artImage'), art);
        await redo();
        expect(card.files.get('front.artImage')).toBeUndefined();
        await undo();
    }

    async function undoOverwriteAndRename(card) {
        await setCardFields({ artImage: otherArt });
        await flushCard();
        await setCardFields({ name: 'Moved image' });
        await flushCard();
        await undo();
        await undo();
        await expectFileContent(card.files.get('front.artImage'), art);
        await redo();
        await redo();
        expect(card.front.name).toBe('Moved image');
        await expectFileContent(card.files.get('front.artImage'), otherArt);
    }

    async function undoClearingDiskImageAcrossReopen() {
        await undo();
        await undo();
        await reopenAtFirstCard();
        artField().clear();
        await flushCard();
        await undo();
        const card = await reopenAtFirstCard();
        await expectFileContent(card.files.get('front.artImage'), art);
    }

    it('undoes and redoes image edits', async () => {
        const card = await addNamedCard('Image card');
        await undoClearingUploadedImage(card);
        await undoCrops();
        const loaded = await reopenAtFirstCard();
        await undoReplacingThenClearing(loaded);
        await undoOverwriteAndRename(loaded);
        await undoClearingDiskImageAcrossReopen();
    }, 30000);

    describe('template changes', () => {
        let card;

        beforeEach(async () => {
            card = await addNamedCard('History card');
            await history.reset();
        });

        function templateField() {
            return new FieldInteractor('template', { faceKey: 'front' }).fieldElement;
        }

        async function changeTemplate(next = 'magic/M15/Saga') {
            await templateField().inputValue(next);
            return next;
        }

        function delayCardFaceLoads(ms) {
            const load = CardFaceModel.prototype.load;
            spyOn(CardFaceModel.prototype, 'load').and.callFake(async function(...args) {
                const result = await load.apply(this, args);
                await new Promise(resolve => { setTimeout(resolve, ms); });
                return result;
            });
        }

        async function openTemplatePicker() {
            await cmTest.click(templateField().button);
            const picker = await eventually(() => document.querySelector(
                'cm-template-picker-modal cm-template-picker'
            ));
            await eventually(() => picker.search.contains(document.activeElement));
            return picker;
        }

        async function setFrontOption(id, value) {
            const field = document.querySelector(
                `cm-options-form[data-face-id="front"] form-field[field-id="${id}"]`
            ).fieldElement;
            await new Promise(resolve => {
                field.addEventListener('cm-field-changed', resolve, { once: true });
                field.inputValue(value);
            });
        }

        it('resets choices a template lacks and restores them on undo', async () => {
            await changeTemplate('magic/M15/Main');
            await setFrontOption('frame', 'dka');
            await flushCard();
            await changeTemplate('magic/M15/Land');
            expect(activeEditorCard.front.frame).toBe('auto');
            await setCardFields({ name: 'Edited as a land' });
            await flushCard();
            expect((await readCardData(card)).front.frame).toBe('auto');

            await undo();
            await undo();
            expect(activeEditorCard.front.template).toBe('magic/M15/Main');
            expect(activeEditorCard.front.frame).toBe('dka');
            expect((await readCardData(card)).front.frame).toBe('dka');

            await redo();
            expect(activeEditorCard.front.template).toBe('magic/M15/Land');
            expect(activeEditorCard.front.frame).toBe('auto');
        });

        it('records the field event and rebuilds the face on change, undo and redo',
           async () => {
               const oldFace = activeEditorCard.front;
               const oldTemplate = oldFace.template;
               const fieldChanged = jasmine.createSpy('fieldChanged');
               document.querySelector('cm-card-form').addEventListener(
                   'cm-field-changed', fieldChanged, { once: true }
               );

               const next = await changeTemplate();
               const changedFace = activeEditorCard.front;
               expect(changedFace).not.toBe(oldFace);
               expect(fieldChanged).toHaveBeenCalledOnceWith(jasmine.objectContaining({
                   detail: {
                       faceId: 'front', fieldId: 'template',
                       oldValue: oldTemplate, newValue: next
                   }
               }));
               expect((await readCardData(card)).front.template).toBe(next);

               await undo();
               const restoredFace = activeEditorCard.front;
               expect(restoredFace).not.toBe(changedFace);
               expect(restoredFace.template).toBe(oldTemplate);
               expect((await readCardData(card)).front.template).toBe(oldTemplate);

               await redo();
               expect(activeEditorCard.front).not.toBe(restoredFace);
               expect(activeEditorCard.front.template).toBe(next);
               expect((await readCardData(card)).front.template).toBe(next);
           });

        it('saves pending edits and keeps them in separate undo steps', async () => {
            await setCardFields({ name: 'Pending template edit' });
            const next = await changeTemplate();
            expect(card.front.template).toBe(next);
            expect(await savedName(card)).toBe('Pending template edit');
            await undo();
            expect(activeEditorCard.front.name).toBe('Pending template edit');
            await undo();
            expect(activeEditorCard.front.name).toBe('History card');
        });

        it('keeps redo available after an unchanged selection', async () => {
            const next = await changeTemplate();
            await undo();
            const field = templateField();
            await field.inputValue(field.value);
            await redo();
            expect(activeEditorCard.front.template).toBe(next);
        });

        it('searches grouped templates and applies the matching result', async () => {
            const picker = await openTemplatePicker();
            const sagaCreature = 'magic/M15/SagaCreature';
            const current = picker.querySelector('[aria-current]');
            expect(getComputedStyle(picker.results).overflowY).toBe('auto');
            const groups = [...picker.familyGroups];
            expect(groups.map(group => group.dataset.family))
                .toEqual(['M15', 'M20', 'Classic', 'Alpha', 'Eighth', 'Spotlight']);
            expect(groups.filter(group => group.open)).toEqual([groups[0]]);
            expect(picker.firstResult.textContent.trim()).toBe('Auto');
            expect(current).toBe(picker.firstResult);
            const firstTile = groups[0].querySelector('button');
            expect(firstTile.querySelector('span').textContent).toBe('M15');
            const icon = firstTile.querySelector('img');
            await eventually(() => icon.naturalWidth > 0);
            expect(icon.getBoundingClientRect().height).toBe(96);
            const sagaTile = [...groups[0].querySelectorAll('button')].find(tile =>
                tile.querySelector('span').textContent === 'M15 Saga Creature'
            );
            const iconOffset = tile =>
                tile.querySelector('img').getBoundingClientRect().top
                - tile.getBoundingClientRect().top;
            expect(iconOffset(sagaTile)).toBeCloseTo(iconOffset(firstTile));
            expect(firstTile.textContent.trim()).toBe('M15');
            expect(picker.results.getBoundingClientRect().width)
                .toBe(picker.parentElement.getBoundingClientRect().width);
            expect(getComputedStyle(picker.search.parentElement).borderBottomWidth)
                .toBe('1px');
            picker.search.value = 'classic saga';
            picker.search.dispatchEvent(new Event('input', { bubbles: true }));
            expect(picker.familyGroups[0].open).toBeTrue();
            picker.search.value = '';
            picker.search.dispatchEvent(new Event('input', { bubbles: true }));
            expect(picker.familyGroups[2].open).toBeFalse();
            picker.search.value = 'm15 saga creature';
            picker.search.dispatchEvent(new Event('input', { bubbles: true }));
            const options = picker.querySelectorAll('[data-option-index]');
            expect(options.length).toBe(1);
            expect(options[0].textContent).toContain('Saga Creature');
            options[0].click();
            await eventually(() => activeEditorCard.front.template === sagaCreature);
            expect((await readCardData(card)).front.template).toBe(sagaCreature);
        });

        it('shows an icon for every template', async () => {
            const picker = await openTemplatePicker();
            const tiles = [...picker.familyGroups]
                .flatMap(group => [...group.querySelectorAll('button')]);
            const missing = tiles.filter(tile => !tile.querySelector('img'))
                .map(tile => tile.textContent.trim());
            expect(tiles.length).toBe(getGameTemplates(activeGame.id).length);
            expect(missing).toEqual([]);
            getActiveModal().close();
        });

        it('cancels with Escape and puts focus back on the template button', async () => {
            const picker = await openTemplatePicker();
            picker.search.dispatchEvent(new KeyboardEvent('keydown', {
                key: 'Escape', bubbles: true
            }));
            await eventually(() =>
                templateField().button.contains(document.activeElement)
            );
            expect(getActiveModal()).toBeNull();
            expect(templateField().value).toBe('auto');
        });

        it('blocks the card form while a picked template loads', async () => {
            await changeTemplate('magic/M15/Main');
            delayCardFaceLoads(300);
            const form = document.querySelector('cm-card-form');
            const picker = await openTemplatePicker();
            picker.firstResult.click();
            await eventually(() => activeEditorCard.front.template === 'auto');
            expect(form.inert).toBeTrue();
            await templateChange();
            expect(form.inert).toBeFalse();
            await setCardFields({ superType: 'Enchantment Creature', subType: 'Saga' });
            await flushCard();
            await eventually(() =>
                activeEditorCard.front.resolvedTemplate.id === 'magic/M15/SagaCreature'
            );
            const saved = await readCardData(card);
            expect(saved.front.superType).toBe('Enchantment Creature');
        });

        it('resolves Auto from the type line and keeps the choice through history',
           async () => {
               await changeTemplate('magic/M15/Main');
               const picker = await openTemplatePicker();
               picker.firstResult.click();
               await templateChange();
               expect(activeEditorCard.front.template).toBe('auto');
               expect(activeEditorCard.front.resolvedTemplate.id).toBe('magic/M15/Main');
               await setCardFields({ superType: 'Enchantment Creature' });
               await flushCard();
               const form = document.querySelector('cm-card-form');
               await setCardFields({ subType: 'Saga' });
               await eventually(() =>
                   activeEditorCard.front.resolvedTemplate.id === 'magic/M15/SagaCreature'
               );
               await form.save.flush();
               expect(templateField().textContent).toContain('Auto · M15 Saga Creature');
               expect((await readCardData(card)).front.template).toBe('auto');
               await undo();
               expect(activeEditorCard.front.resolvedTemplate.id).toBe('magic/M15/Main');
               await redo();
               expect(activeEditorCard.front.resolvedTemplate.id)
                   .toBe('magic/M15/SagaCreature');
               await changeTemplate('magic/M15/Main');
               await undo();
               expect(activeEditorCard.front.template).toBe('auto');
               expect(activeEditorCard.front.resolvedTemplate.id)
                   .toBe('magic/M15/SagaCreature');
           });

        it('saves project option defaults for new cards and newly available options',
           async () => {
               await changeTemplate('magic/M15/Token');
               const workspace = await cmTest.openSettings();
               const tabId = 'cm-card-defaults-settings';
               const tab = await selectSettingsTab(workspace, tabId);
               const field = tab.querySelector('form-field[field-id="symbolOrder"]')
                   .fieldElement;
               expect(field.value).toBe('template-default');
               expect(field.field.options[0].name).toBe('Standard (default)');
               expect(field.field.options.map(option => option.id))
                   .not.toContain('standard');
               field.inputValue('custom');
               await eventually(() => activeProject.cardOptionDefaults?.symbolOrder
                   === 'custom');
               await cmTest.closeSettings();
               await workspace.saveProject.flush();
               await changeTemplate('magic/M15/Main');
               expect(activeEditorCard.front.symbolOrder).toBe('custom');
               expect((await readCardData(card)).front.symbolOrder).toBe('custom');

               const created = await createCard();
               expect((await readCardData(created)).front.symbolOrder).toBe('custom');
               await reopenProject();
               expect(activeProject.cardOptionDefaults.symbolOrder).toBe('custom');
           });

        it('discovers template and subcard options and saves scoped overrides',
           async () => {
               await changeTemplate('magic/M15/Token');
               const workspace = await cmTest.openSettings();
               const tabId = 'cm-card-defaults-settings';
               const tab = await selectSettingsTab(workspace, tabId);
               const setting = id => tab.querySelector(`form-field[field-id="${id}"]`)
                   ?.fieldElement;
               const groupLabel = id => setting(id).closest('form-group')
                   .querySelector('h2').textContent;
               expect(groupLabel('frame')).toBe('Frame');
               const frameChoices = setting('frame').field.options;
               expect(frameChoices[0].name).toBe('Multiple values');
               expect(frameChoices.map(option => option.id)).toContain('auto');
               const artSizeChoices = setting('artSize').field.options;
               expect(artSizeChoices[0].name).toBe('Auto (default)');
               expect(artSizeChoices.map(option => option.id)).not.toContain('auto');
               expect(groupLabel('centerText')).toBe('Text');
               const chopTop = setting('chopTop');
               const chopField = chopTop.closest('form-field');
               expect(chopField.hasAttribute('optional')).toBeFalse();
               const textRow = chopField.parentElement;
               const centerText = setting('centerText').closest('form-field');
               const selectRow = centerText.parentElement;
               expect(textRow.contains(setting('chopBottom'))).toBeTrue();
               expect(textRow).not.toBe(selectRow);
               expect(getComputedStyle(textRow).gridTemplateColumns).toContain('subgrid');
               chopTop.inputValue('3');
               await eventually(() => activeProject.cardOptionDefaults?.chopTop === '3');
               chopTop.inputValue('');
               const defaults = activeProject.cardOptionDefaults;
               await eventually(() => !Object.hasOwn(defaults, 'chopTop'));
               expect(setting('nameFont')).toBeDefined();
               expect(setting('frame').field.options.map(option => option.id))
                   .toContain('snow');
               expect(setting('rarity')).toBeUndefined();
               setting('frame').inputValue('snow');
               await eventually(() => activeProject.cardOptionDefaults?.frame === 'snow');
               setting('symbolOrder').inputValue('custom');
               await eventually(() => activeProject.cardOptionDefaults?.symbolOrder
                   === 'custom');

               const scope = setting('scope');
               scope.inputValue('template:magic/M15/Token');
               await eventually(() => !setting('symbolOrder'));
               expect(setting('nameFont')).toBeUndefined();
               expect(groupLabel('crownStyle')).toBe('Token Frame');
               scope.inputValue('template:magic/M15/Split');
               await eventually(() => setting('symbolOrder'));
               expect(groupLabel('symbolOrder')).toBe('Cost');
               expect(tab.querySelectorAll('form-field[field-id="symbolOrder"]').length)
                   .toBe(1);
               const symbolOrder = setting('symbolOrder');
               expect(symbolOrder.value).toBe('template-default');
               expect(symbolOrder.field.options[0].name).toBe('Custom (default)');
               symbolOrder.inputValue('standard');
               const split = 'magic/M15/Split';
               await eventually(() =>
                   activeProject.templateOptionDefaults?.[split]?.symbolOrder
                       === 'standard'
               );
               await cmTest.closeSettings();
               await workspace.saveProject.flush();
               await changeTemplate(split);
               const { top, bottom } = (await readCardData(card)).front;
               expect(top.symbolOrder).toBe('standard');
               expect(bottom.symbolOrder).toBe('standard');
               const created = await createCard();
               const { front } = await readCardData(created);
               expect(front.symbolOrder).toBe('custom');
               expect(front.frame).toBeUndefined();
               expect(activeEditorCard.front.frame).toBe('auto');
               await reopenProject();
               expect(activeProject.templateOptionDefaults[split].symbolOrder)
                   .toBe('standard');
           });

        it('refreshes Auto when the project family changes and persists the preference',
           async () => {
               await setCardFields({ superType: 'Enchantment', subType: 'Saga' });
               await changeTemplate('auto');
               expect(activeEditorCard.front.resolvedTemplate.id).toBe('magic/M15/Saga');
               const workspace = await cmTest.openSettings();
               const tabId = 'cm-magic-project-details';
               const tab = await selectSettingsTab(workspace, tabId);
               const field = tab.querySelector(
                   'form-field[field-id="preferredTemplateFamily"]'
               ).fieldElement;
               expect(field.value).toBe('M15');
               expect(field.field.options.map(option => option.id))
                   .toEqual(jasmine.arrayWithExactContents(
                       ['Alpha', 'Classic', 'Eighth', 'M15']
                   ));
               field.inputValue('Classic');
               await eventually(() =>
                   activeEditorCard.front.resolvedTemplate.id === 'magic/Classic/Saga'
               );
               await cmTest.closeSettings();
               await workspace.saveProject.flush();
               const [reopened] = (await reopenProject()).cards;
               await selectCard(reopened);
               expect(activeProject.preferredTemplateFamily).toBe('Classic');
               expect(activeEditorCard.front.template).toBe('auto');
               expect(activeEditorCard.front.resolvedTemplate.id)
                   .toBe('magic/Classic/Saga');
               const created = await createCard();
               expect((await readCardData(created)).front.template).toBe('auto');
               expect(activeEditorCard.front.resolvedTemplate.id)
                   .toBe('magic/Classic/Main');
               const picker = await openTemplatePicker();
               const expanded = [...picker.familyGroups].filter(group => group.open);
               expect(expanded.map(group => group.dataset.family)).toEqual(['Classic']);
               getActiveModal().close();
           });

        it('retains layout-specific data when Auto switches layouts', async () => {
            await changeTemplate('auto');
            await setCardFields({ superType: 'Planeswalker' });
            await flushCard();
            await setCardFields({ loyalty: '4' });
            await flushCard();
            await setCardFields({ superType: 'Creature' });
            await flushCard();
            await setCardFields({ name: 'Changed while using the default layout' });
            await flushCard();
            await setCardFields({ superType: 'Planeswalker' });
            await flushCard();
            expect(activeEditorCard.front.loyalty).toBe('4');
            expect((await readCardData(card)).front.template).toBe('auto');
        });

        it('keeps the back face active and restores typing focus when Auto changes it',
           async () => {
               await toggleFace('back');
               const back = { faceKey: 'back' };
               const type = new FieldInteractor('superType', back);
               const template = new FieldInteractor('template', back);
               await template.fieldElement.inputValue('auto');
               type.fieldElement.input.focus();
               await eventually(() =>
                   type.fieldElement.input.contains(document.activeElement)
               );
               await setCardFields({ superType: 'Planeswalker' }, back);
               await flushCard();
               expect(activeEditorCard.back.resolvedTemplate.id).toBe('magic/M15/Walker');
               expect(activeEditorCard.front.template).toBe('auto');
               expect(document.querySelector('cm-card-form').activeFaceId).toBe('back');
               const rebuiltType = new FieldInteractor('superType', back).fieldElement;
               await eventually(() =>
                   rebuiltType.input.contains(document.activeElement)
               );
           });

        it('keeps a manual template fixed as the type line changes', async () => {
            await changeTemplate('magic/M15/Walker');
            await setCardFields({ superType: 'Enchantment', subType: 'Saga' });
            await flushCard();
            expect(activeEditorCard.front.resolvedTemplate.id).toBe('magic/M15/Walker');
        });

        it('replays changes on the original card after selection moves', async () => {
            const other = await addNamedCard('Other card');
            await selectCard(card);
            await history.reset();
            const before = card.front.template;
            const next = await changeTemplate();
            await selectCard(other);
            const editor = activeEditorCard;
            await undo();
            expect(card.front.template).toBe(before);
            expect(activeEditorCard).toBe(editor);
            await redo();
            expect(card.front.template).toBe(next);
            expect(activeEditorCard).toBe(editor);
        });
    });

    describe('regressions', () => {
        let card;

        async function loadDiskImage() {
            card = await addNamedCard('History card', { artImage: art });
            card = await reopenAtFirstCard();
            return artField();
        }

        it('finishes undo in the old project before replacing it', async () => {
            card = await addNamedCard('History card', { artImage: art });
            const url = activeEditorCard.front.artImage.imageUrl;
            await history.reset();
            await setCardFields({ name: 'Before switching' });
            await flushCard();
            const entered = deferred();
            const finish = deferred();
            const originalProject = activeProject;
            const save = card.save.bind(card);
            spyOn(card, 'save').and.callFake(async () => {
                entered.resolve();
                await finish.promise;
                expect(activeProject).toBe(originalProject);
                await save();
            });
            const undoing = undo();
            await entered.promise;
            const nextProject = createTestProject();
            finish.resolve();
            await Promise.all([undoing, nextProject]);
            expect(activeProject).not.toBe(originalProject);
            await expectAsync(fetch(url)).toBeRejected();
            await undo();
            await redo();
            expect(activeProject.cards.length).toBe(0);
        });

        it('waits for a slow image read before a save deletes its file', async () => {
            const field = await loadDiskImage();
            const url = field.value.imageUrl;
            const path = card.files.get('front.artImage');
            const entered = deferred();
            const finish = deferred();
            const fetchImage = window.fetch.bind(window);
            spyOn(window, 'fetch').and.callFake(async (input, ...args) => {
                if (input !== url) return fetchImage(input, ...args);
                entered.resolve();
                await finish.promise;
                return fetchImage(input, ...args);
            });
            field.clear();
            await entered.promise;
            let complete = false;
            const saving = flushCard().then(() => { complete = true; });
            try {
                await expectFilesExist([path]);
                expect(complete).toBeFalse();
            } finally {
                finish.resolve();
            }
            await saving;
            await expectFilesRemoved([path]);
            await undo();
            await expectFileContent(card.files.get('front.artImage'), art);
        });

        it('keeps an image on disk when it cannot be retained, and allows a retry',
           async () => {
               const field = await loadDiskImage();
               const image = field.value;
               const url = image.imageUrl;
               const path = card.files.get('front.artImage');
               const fetchImage = window.fetch.bind(window);
               const read = spyOn(window, 'fetch').and.callFake((input, ...args) => {
                   if (input === url)
                       return Promise.resolve(new Response(null, { status: 503 }));
                   return fetchImage(input, ...args);
               });
               field.clear();
               await expectAsync(flushCard())
                   .toBeRejectedWithError(`Cannot retain image: ${url}`);
               expect(await platform.checkFileExists(path)).toBeTrue();
               read.and.callThrough();
               await history.push(card, new CustomEvent('cm-field-changed', { detail: {
                   faceId: 'front', fieldId: 'artImage',
                   oldValue: image, newValue: new ImageFieldValue()
               } }));
               const saving = document.querySelector('cm-card-form').save();
               await flushCard();
               await saving;
               await undo();
               await expectFileContent(card.files.get('front.artImage'), art);
           });
    });
});
