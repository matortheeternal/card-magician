const L = localize('hotkey-settings');
const modifierPrefix = /^(Ctrl|Shift|Alt|Meta)\+/;

export function keycaps(shortcut) {
    const keys = [];
    let remaining = shortcut;
    let modifier = remaining.match(modifierPrefix);
    while (modifier) {
        keys.push(modifier[1]);
        remaining = remaining.slice(modifier[0].length);
        modifier = remaining.match(modifierPrefix);
    }
    keys.push(remaining);
    return keys.map(label => {
        const key = document.createElement('kbd');
        key.textContent = label;
        return key;
    });
}

export function shortcutControls(binding) {
    return binding.shortcuts.map(shortcut => {
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.dataset.clickAction = 'edit';
        edit.dataset.shortcut = shortcut;
        const label = L`Change ${shortcut} for ${binding.label()}`;
        edit.setAttribute('aria-label', label);
        edit.title = label;
        edit.append(...keycaps(shortcut));
        return edit;
    });
}

function menuItem(action, label, shortcut) {
    const item = document.createElement('ltc-menu-item');
    item.value = action;
    item.textContent = label;
    if (shortcut) item.dataset.shortcut = shortcut;
    return item;
}

export function shortcutMenuItems(binding) {
    const items = binding.shortcuts.map(shortcut =>
        menuItem('remove', L`Remove ${shortcut}`, shortcut));
    const clear = menuItem('clear', L`Remove all hotkeys`);
    clear.disabled = !items.length;
    return [
        ...items,
        clear,
        menuItem('reset', L`Reset to default`),
        menuItem('add', L`Add shortcut`),
    ];
}
