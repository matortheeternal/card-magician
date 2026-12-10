export default class CardskinColor {
    static listFor(cardskin) {
        const keys = Object.keys(cardskin.metadata.colors ?? {});
        return keys.map(key => new CardskinColor(cardskin, key));
    }

    constructor(cardskin, key) {
        this.cardskin = cardskin;
        this.key = key;
    }

    get definition() {
        return this.cardskin.metadata.colors[this.key];
    }

    get name() {
        return this.definition.name || this.key.toUpperCase();
    }

    get sourceName() {
        return this.cardskin.name;
    }

    get binding() {
        return { id: this.cardskin.id, color: this.key };
    }

    get itemDefaults() {
        return {
            symbol: this.key.toUpperCase(),
            cardskin: this.binding,
            checkColorPie: Boolean(this.cardskin.pie(this.key))
        };
    }

    isBoundTo(item) {
        const binding = item.cardskin;
        return binding?.id === this.cardskin.id && binding.color === this.key;
    }

    createItem(manager) {
        return Object.assign(manager.create(this.name), this.itemDefaults);
    }
}
