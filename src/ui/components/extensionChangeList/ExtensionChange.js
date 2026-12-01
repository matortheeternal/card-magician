export default class ExtensionChange {
    get selectable() {
        return true;
    }

    get checked() {
        return this.selectable;
    }

    get isUnavailable() {
        return !this.selectable && !this.checked;
    }

    get details() {
        return '';
    }

    get badges() {
        return [];
    }

    get tooltipLines() {
        return [];
    }

    get tooltip() {
        return this.tooltipLines.join('\n');
    }

    renderActions() {
        return '';
    }
}
