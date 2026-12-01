export default class DraftmancerSlot {
    constructor(name, count, sheets) {
        this.name = name;
        this.count = count;
        this.sheets = sheets;
    }

    toJSON() {
        return {
            name: this.name,
            count: this.count,
            sheets: this.sheets.map(({ name, weight }) => ({ name, weight }))
        };
    }
}
