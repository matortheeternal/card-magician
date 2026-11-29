import './HotkeySettings.js';
import { startHotkeyDispatch } from '../systems/hotkeySystem.js';
import '../systems/dialogSystem.js';
import MenuRenderer from '../menus/MenuRenderer.js';
import ReactiveMenu from '../menus/ReactiveMenu.js';
import { registerHotkey } from '../systems/hotkeyBindings.js';
import platform from '../../shared/platformAdapter.js';

describe('Hotkey settings', () => {
    let first, second, settings, menu, container, store;

    beforeAll(startHotkeyDispatch);

    beforeEach(() => {
        store = spyOn(platform, 'storeData').and.resolveTo();
        first = registerHotkey(
            'test-hotkey-first', () => 'First', 'Ctrl+Alt+F8',
            jasmine.createSpy('first action')
        );
        second = registerHotkey(
            'test-hotkey-second', () => 'Second', 'Ctrl+Alt+F9',
            jasmine.createSpy('second action')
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

    it('reassigns a duplicate, updates menus, and saves both changes', async () => {
        const button = settings.querySelector('#key-test-hotkey-first');
        const combo = { ctrlKey: true, altKey: true };
        button.click();
        keydown(button, 'F9', combo);

        expect(first.shortcut).toBe('Ctrl+Alt+F9');
        expect(second.shortcut).toBeNull();
        expect(button.textContent).toBe('Ctrl+Alt+F9');
        expect(settings.querySelector('#key-test-hotkey-second').textContent)
            .toBe('Unassigned');
        const [firstBadge, secondBadge] = menu.querySelectorAll('cm-menu-hotkey');
        expect(firstBadge.textContent).toBe('Ctrl+Alt+F9');
        expect(secondBadge.hidden).toBeTrue();
        expect(first.action).not.toHaveBeenCalled();
        expect(second.action).not.toHaveBeenCalled();

        keydown(button, 'F9', { ...combo, repeat: true });
        expect(first.action).not.toHaveBeenCalled();
        keydown(document.body, 'F9', combo);
        expect(first.action).toHaveBeenCalledTimes(1);

        await new Promise(resolve => { setTimeout(resolve, 0); });
        expect(store).toHaveBeenCalledOnceWith('hotkeys', jasmine.objectContaining({
            [first.id]: 'Ctrl+Alt+F9',
            [second.id]: null,
        }));
    });

    it('ignores standalone keys while recording and cancels with Escape', () => {
        const button = settings.querySelector('#key-test-hotkey-first');
        button.click();
        const original = first.shortcut;
        keydown(button, 'a');
        keydown(button, 'Control', { ctrlKey: true });
        expect(first.shortcut).toBe(original);
        expect(keydown(button, 'Escape').defaultPrevented).toBeTrue();
        expect(button.textContent).toBe(original);
        expect(store).not.toHaveBeenCalled();
    });
});
