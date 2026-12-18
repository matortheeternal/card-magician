import CardSheetPair from './CardSheetPair.js';
import { addNativeExporter } from '../exporterManager.js';
import form from './form.html.js';
import { selectedExportCards } from '../exportSelection.js';
import * as progress from '../../../ui/systems/progressSystem.js';

const L = localize('card-sheet-exporter');

export default class CardSheetExporter extends CardMagicianExporter {
    static get options() {
        return [{
            id: 'imageType',
            label: L`Image Type`,
            type: 'select',
            options: [
                { id: 'png', name: L`PNG` },
                { id: 'jpg', name: L`JPG` },
            ]
        }, {
            id: 'quality',
            label: L`Image Quality`,
            default: '0.92'
        }, {
            id: 'scale',
            label: L`Scale`,
            default: '1'
        }, {
            id: 'columns',
            label: L`Columns`,
            default: '10'
        }, {
            id: 'rows',
            label: L`Rows`,
            default: '7'
        }, {
            id: 'gap',
            label: L`Gap`,
            default: '0'
        }, {
            id: 'backFaceMode',
            label: L`Back Face Mode`,
            type: 'select',
            options: [
                { id: 'adjacent', name: 'Adjacent' },
                { id: 'separate', name: 'Separate' },
            ]
        }, {
            id: 'backgroundColor',
            label: L`Background Color`,
            type: 'color',
            default: 'white'
        }, {
            id: 'leaveLastEmpty',
            label: L`Leave Last Slot Empty`,
            type: 'switch',
            default: true
        }];
    }

    get activeSheet() {
        return this.sheets[this.sheets.length - 1];
    }

    appendNewCardSheet() {
        const sheetNumber = this.sheets.length + 1;
        this.sheets.push(new CardSheetPair(this.config, sheetNumber));
    }

    get selectedCards() {
        return this.exportCards ?? selectedExportCards();
    }

    /**
     * Returns how many card faces the sheets for these cards hold.
     *
     * @param {Array<CardMagicianCard>} cards
     * @returns {number}
     */
    countFaces(cards) {
        const pair = new CardSheetPair(this.config, 0);
        return cards.reduce((total, card) => {
            return total + (card.back && pair.adjacentBackFaces ? 2 : 1);
        }, 0);
    }

    async prepare() {
        this.sheets = [];
        const cards = this.selectedCards;
        this.cardCount = cards.length;
        for (const card of cards) {
            if (!this.activeSheet?.hasSpaceFor(card))
                this.appendNewCardSheet();
            this.activeSheet.add(card);
        }
    }

    // Says which cards are rendered next, unless this is one part of an export
    // split between windows, whose progress is reported for the whole.
    reportSheet(sheet, first) {
        const last = first + sheet.cardCount - 1;
        if (this.exportCards) return;
        progress.setOperation(L`Rendering cards ${first}–${last} of ${this.cardCount}`);
    }

    async *produce() {
        let first = 1;
        for (const sheet of this.sheets) {
            this.reportSheet(sheet, first);
            first += sheet.cardCount;
            for await (const value of sheet.produce())
                yield value;
        }
    }

    getOutputCount() {
        return this.sheets.reduce((total, sheet) => {
            return total + sheet.getOutputCount();
        }, 0);
    }
}

addNativeExporter({
    id: 'CardSheetExporter',
    internal: true,
    folder: 'sheets',
    description: 'Exports to a sheet of cards.',
    version: '0.0',
    ExporterForm: form,
    ExporterClass: CardSheetExporter
});
