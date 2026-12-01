import DraftmancerSheet from './DraftmancerSheet.js';
import DraftmancerSlot from './DraftmancerSlot.js';
import SheetNames from './SheetNames.js';

function warn(message) {
    log('export').warn(`Draftmancer: ${message}`);
}

function isPositiveInteger(value) {
    return Number.isInteger(value) && value > 0;
}

export default class PackLayout {
    constructor(pack, cards) {
        this.cards = cards;
        this.sheetNames = new SheetNames();
        this.slots = [];
        for (const slot of pack) this.addSlot(slot);
    }

    get sheets() {
        return this.slots.flatMap(slot => slot.sheets);
    }

    get usedCards() {
        const used = new Set(this.sheets.flatMap(sheet => sheet.cards));
        return this.cards.filter(card => used.has(card));
    }

    addSlot(slot) {
        const count = Number(slot.count);
        if (count === 0) return;
        if (!isPositiveInteger(count))
            return warn(`skipped slot "${slot.label}" with invalid count ${slot.count}.`);
        const sheets = this.createSheets(slot);
        if (!sheets.length)
            return warn(`skipped slot "${slot.label}" because it resolves to no cards.`);
        this.slots.push(new DraftmancerSlot(slot.label, count, sheets));
    }

    createSheets(slot) {
        const sheets = [];
        for (const pool of slot.pool) {
            const sheet = this.createSheet(slot, pool);
            if (sheet) sheets.push(sheet);
        }
        return sheets;
    }

    createSheet(slot, pool) {
        const weight = Number(pool.weight);
        if (!isPositiveInteger(weight)) {
            const reason = `invalid weight ${pool.weight}`;
            return warn(`skipped pool "${pool.expression}" with ${reason}.`);
        }
        const cards = this.filterCards(pool.expression);
        if (!cards) return;
        if (!cards.length)
            return warn(`skipped pool "${pool.expression}" because it matches no cards.`);
        const name = this.sheetNames.claim(this.sheetLabel(slot, pool));
        return new DraftmancerSheet(name, cards, weight);
    }

    sheetLabel(slot, pool) {
        if (slot.pool.length === 1) return slot.label;
        return `${slot.label} ${slot.pool.indexOf(pool) + 1}`;
    }

    filterCards(expression) {
        try {
            return Array.from(activeGame.filter(this.cards, expression));
        } catch (error) {
            warn(`skipped pool "${expression}" because it failed: ${error.message}`);
        }
    }
}
