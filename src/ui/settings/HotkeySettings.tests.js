import './HotkeySettings.js';
import { startHotkeyDispatch } from '../systems/hotkeySystem.js';
import '../systems/dialogSystem.js';
import MenuRenderer from '../menus/MenuRenderer.js';
import ReactiveMenu from '../menus/ReactiveMenu.js';
import { initializeHotkeyBindings, registerHotkey } from '../systems/hotkeyBindings.js';
import platform from '../../shared/platformAdapter.js';

describe('Hotkey settings', () => {
    let fixtureId = 0;
    let first, second, settings, menu, container, store;

    beforeAll(startHotkeyDispatch);

    beforeEach(() => {
        fixtureId++;
        store = spyOn(platform, 'storeData').and.resolveTo();
        second = registerHotkey(
            'editing', `test-hotkey-second-${fixtureId}`, () => 'Second', 'Ctrl+Alt+F9',
            jasmine.createSpy('second action')
        );
        first = registerHotkey(
            'editing', `test-hotkey-first-${fixtureId}`, () => 'First', 'Ctrl+Alt+F8',
            jasmine.createSpy('first action')
        );
        settings = document.createElement('cm-hotkey-settings');
        const commands = new ReactiveMenu();
        menu = new MenuRenderer().render({
            items: [commands.hotkeyItem(first), commands.hotkeyItem(second)]
        });
        container = document.createElement('div');
        container.append(settings, menu);
        document.body.append(container);
    });

    afterEach(() => {
        container.remove();
        first.remove();
        second.remove();
    });

    function keydown(target, key, options = {}) {
        const event = new KeyboardEvent('keydown', {
            key, bubbles: true, composed: true, cancelable: true, ...options
        });
        target.dispatchEvent(event);
        return event;
    }

    const combo = { ctrlKey: true, altKey: true };

    function row(binding) {
        return settings.querySelector(`tr[data-binding-id="${binding.id}"]`);
    }

    function editControl(binding) {
        return row(binding).querySelector('button[data-click-action="edit"]');
    }

    function trigger(binding) {
        return row(binding).querySelector('button[data-slot="trigger"]');
    }

    function select(binding, action) {
        const menu = row(binding).querySelector('ltc-menu');
        const item = [...menu.children].find(entry => entry.value === action);
        menu.dispatchEvent(new CustomEvent('ltc-select', {
            bubbles: true, detail: { item }
        }));
    }

    function record(binding, action, key) {
        if (action === 'add') {
            select(binding, action);
            keydown(trigger(binding), key, combo);
            return;
        }
        const button = editControl(binding);
        button.click();
        keydown(button, key, combo);
    }

    function waitForSave() {
        return new Promise(resolve => { setTimeout(resolve, 0); });
    }

    it('shows actions in alphabetical order within their group', () => {
        const group = row(first).parentElement;
        expect(row(second).parentElement).toBe(group);
        const details = group.closest('ltc-details');
        expect(details.hasAttribute('open')).toBeTrue();
        expect(details.querySelector('[data-slot="summary"]').textContent)
            .toBe('Editing');
        expect([...group.rows].indexOf(row(first))).toBeLessThan(
            [...group.rows].indexOf(row(second))
        );
    });

    it('moves only the conflicting shortcut and dispatches both shortcuts', async () => {
        record(second, 'add', 'F10');
        record(first, 'add', 'F9');

        expect(first.shortcuts).toEqual(['Ctrl+Alt+F8', 'Ctrl+Alt+F9']);
        expect(second.shortcuts).toEqual(['Ctrl+Alt+F10']);
        const [firstBadge, secondBadge] = menu.querySelectorAll('cm-menu-hotkey');
        expect(firstBadge.textContent).toBe('Ctrl+Alt+F8');
        expect(secondBadge.textContent).toBe('Ctrl+Alt+F10');
        expect(first.action).not.toHaveBeenCalled();
        expect(second.action).not.toHaveBeenCalled();

        keydown(document.body, 'F9', { ...combo, repeat: true });
        expect(first.action).not.toHaveBeenCalled();
        keydown(document.body, 'F8', combo);
        keydown(document.body, 'F9', combo);
        expect(first.action).toHaveBeenCalledTimes(2);

        await waitForSave();
        expect(store).toHaveBeenCalledOnceWith('hotkeys', jasmine.objectContaining({
            [first.id]: ['Ctrl+Alt+F8', 'Ctrl+Alt+F9'],
            [second.id]: ['Ctrl+Alt+F10'],
        }));
    });

    it('replaces a shortcut in place and can remove the last shortcut', async () => {
        record(first, 'edit', 'F11');
        expect(first.shortcuts).toEqual(['Ctrl+Alt+F11']);
        select(first, 'remove');
        expect(first.shortcuts).toEqual([]);
        expect(menu.querySelector('cm-menu-hotkey').hidden).toBeTrue();
        expect(trigger(first)).toBe(document.activeElement);
        await waitForSave();
        expect(store).toHaveBeenCalledOnceWith('hotkeys', jasmine.objectContaining({
            [first.id]: [],
        }));
    });

    it('clears all shortcuts and restores a reassigned default', async () => {
        record(second, 'add', 'F8');
        record(first, 'add', 'F11');
        record(first, 'add', 'F12');
        select(first, 'clear');
        expect(first.shortcuts).toEqual([]);

        select(first, 'reset');
        expect(first.shortcuts).toEqual(['Ctrl+Alt+F8']);
        expect(second.shortcuts).toEqual(['Ctrl+Alt+F9']);
        await waitForSave();
        const [, overrides] = store.calls.mostRecent().args;
        expect(Object.hasOwn(overrides, first.id)).toBeFalse();
        expect(overrides[second.id]).toEqual(['Ctrl+Alt+F9']);
    });

    it('loads shortcuts and cleared actions from the previous format', async () => {
        spyOn(platform, 'getStoredData').and.resolveTo({
            [first.id]: 'Ctrl+Alt+F11',
            [second.id]: null,
        });
        await initializeHotkeyBindings();
        expect(first.shortcuts).toEqual(['Ctrl+Alt+F11']);
        expect(second.shortcuts).toEqual([]);
    });

    it('leaves the keycaps in place while recording and cancels with Escape', () => {
        const button = editControl(first);
        button.click();
        keydown(button, 'a');
        keydown(button, 'Control', { ctrlKey: true });
        expect(first.shortcuts).toEqual(['Ctrl+Alt+F8']);
        expect([...button.querySelectorAll('kbd')].map(key => key.textContent))
            .toEqual(['Ctrl', 'Alt', 'F8']);
        expect(settings.status.textContent).toContain('Escape');
        expect(settings.pressedKeys.textContent).toBe('Ctrl');
        const release = new KeyboardEvent('keyup', { key: 'Control', bubbles: true });
        button.dispatchEvent(release);
        expect(settings.pressedKeys.textContent).toBe('');
        expect(keydown(button, 'Escape').defaultPrevented).toBeTrue();
        expect(settings.status.textContent).toBe('');
        expect(store).not.toHaveBeenCalled();
    });
});
