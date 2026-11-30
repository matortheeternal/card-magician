export default class ReactiveMenu {
    id;
    title;
    DIVIDER = { isDivider: true };

    menuItem(label, action) {
        return { label, value: label.toCamelCase(), action };
    }

    hotkeyItem(binding, options = {}) {
        return { ...this.menuItem(binding.label(), binding.action), binding, ...options };
    }

    menuItemGroup(label, items) {
        return { label, value: label.toCamelCase(), items };
    }

    desktopOnly(action) {
        return { ...action, desktopOnly: true };
    }

    showInContext(action) {
        return { ...action, showInContext: true };
    }

    desktopMenuItem(label, action) {
        return {
            desktopOnly: true,
            ...this.menuItem(label, action)
        };
    }

    get items() {
        return [];
    }
}
