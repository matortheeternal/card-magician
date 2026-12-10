const PROJECT_COLOR_DEFAULTS = { color: '#e07b39', recolorBase: 'w' };

export default class CustomColorEntry {
    static createProjectColor(manager) {
        const item = Object.assign(manager.create(), PROJECT_COLOR_DEFAULTS);
        return new CustomColorEntry(item);
    }

    constructor(item, cardskinColor = null) {
        this.item = item;
        this.cardskinColor = cardskinColor;
    }

    get isEnabled() {
        return Boolean(this.item?.enabled);
    }

    get isFromCardskin() {
        return Boolean(this.cardskinColor);
    }

    get name() {
        return this.item?.name ?? this.cardskinColor.name;
    }

    setEnabled(enabled, manager) {
        this.item ??= this.cardskinColor.createItem(manager);
        this.item.enabled = enabled;
    }
}
