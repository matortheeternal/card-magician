import CardMagicianExporter from '../CardMagicianExporter.js';
import CardSheetArtifact from '../CardSheetExporter/CardSheetArtifact.js';
import CardSheetPair from '../CardSheetExporter/CardSheetPair.js';
import { addNativeExporter } from '../exporterManager.js';
import PrintGeometry from '../print/PrintGeometry.js';
import PrintFaceRenderer from '../print/PrintFaceRenderer.js';
import {
    bleedStrategyOptions,
    createBleedStrategy
} from '../print/bleed/bleedStrategies.js';
import { loadImage } from '../../../shared/imageUtils.js';
import * as progress from '../../../ui/systems/progressSystem.js';
import PrintDocument from './PrintDocument.js';
import SheetLayout from './SheetLayout.js';
import { findPageSize, pageSizeOptions } from './pageSizes.js';
import form from './form.html.js';

const L = localize('print-pdf-exporter');
const PRINT_DPI = 300;

export const PRINT_PDF_EXPORTER_ID = 'PrintPdfExporter';
export const PRINT_PDF_FILE_NAME = 'cards.pdf';

export default class PrintPdfExporter extends CardMagicianExporter {
    saveOutputs = true;

    static get options() {
        return [{
            id: 'pageSize',
            label: L`Page Size`,
            type: 'select',
            options: pageSizeOptions()
        }, {
            id: 'gap',
            label: L`Gap Between Cards (mm)`,
            default: '0',
            hint: L`Space between cards makes cutting more forgiving. The space is
                    filled with bleed, extending each card halfway into the gap.`
        }, {
            id: 'bleedStyle',
            label: L`Bleed Style`,
            type: 'select',
            options: bleedStrategyOptions(),
            hint: L`How bleed is filled when there is a gap between cards.`
        }, {
            id: 'cropMarks',
            label: L`Crop Marks`,
            type: 'select',
            default: 'show',
            options: [
                { id: 'show', name: L`Show` },
                { id: 'hide', name: L`Hide` }
            ]
        }, {
            id: 'printBacks',
            label: L`Print Card Backs`,
            type: 'select',
            default: 'yes',
            options: [
                { id: 'yes', name: L`Yes` },
                { id: 'no', name: L`No` }
            ],
            hint: L`Adds an alternating mirrored back page after each front page
                    so card backs line up when laminated or printed duplex.`
        }];
    }

    get printSize() {
        return activeGame.printSize;
    }

    get layout() {
        return this._layout ??= new SheetLayout(
            findPageSize(this.config.pageSize),
            this.printSize,
            parseFloat(this.config.gap) || 0
        );
    }

    get geometry() {
        const bleed = this.layout.bleed;
        return new PrintGeometry(this.printSize, { dpi: PRINT_DPI, bleed });
    }

    get renderer() {
        return this._renderer ??= new PrintFaceRenderer(
            this.geometry,
            createBleedStrategy(this.config.bleedStyle)
        );
    }

    get showCropMarks() {
        return this.config.cropMarks === 'show' || this.config.cropMarks === true;
    }

    get includeCardBacks() {
        return this.config.printBacks === 'yes' || this.config.printBacks === true;
    }

    get sheetConfig() {
        return {
            backFaceMode: this.includeCardBacks ? 'separate' : 'adjacent',
            columns: this.layout.columns,
            rows: this.layout.rows,
            gap: 0,
            leaveLastEmpty: false
        };
    }

    get activeSheet() {
        return this.sheets.at(-1);
    }

    get pageCount() {
        return this.sheets.reduce((total, sheet) => {
            return total + 1 + (sheet.back.length ? 1 : 0);
        }, 0);
    }

    appendSheet() {
        const sheetNumber = this.sheets.length + 1;
        this.sheets.push(new CardSheetPair(this.sheetConfig, sheetNumber));
    }

    async prepare() {
        this.sheets = [];
        for (const card of activeProject.cards) {
            if (!this.activeSheet?.hasSpaceFor(card)) this.appendSheet();
            this.activeSheet.add(card);
        }
    }

    async embedDefaultBack(document) {
        const imageUrl = activeProject.backImageUrl;
        if (!imageUrl) return null;
        const image = await loadImage(imageUrl);
        return await document.embedFace(this.renderer.render(image));
    }

    async getDefaultBack(document) {
        this._defaultBackPromise ??= this.embedDefaultBack(document);
        return await this._defaultBackPromise;
    }

    async *produce() {
        this._defaultBackPromise = null;
        const document = await PrintDocument.create(this.layout);
        const totalPages = this.pageCount;
        let pageNumber = 0;
        for (const sheet of this.sheets) {
            progress.setOperation(L`Printing page ${++pageNumber} of ${totalPages}`);
            await this.printFrontSheet(document.addPage(), sheet.front);
            if (!sheet.back.length) continue;
            progress.setOperation(L`Printing page ${++pageNumber} of ${totalPages}`);
            await this.printBackSheet(document, document.addPage(), sheet.back);
        }
        yield { filePath: PRINT_PDF_FILE_NAME, artifact: document };
    }

    async printFrontSheet(page, sheet) {
        let slotIndex = 0;
        const options = { width: this.renderer.renderWidth };
        for await (const { cardCanvas } of sheet.cardOutputs(options))
            await this.printFace(page, slotIndex++, cardCanvas);
        if (this.showCropMarks) page.drawCropMarks();
    }

    partitionBackSlots(sheet) {
        const customBacks = new CardSheetArtifact(this.sheetConfig);
        const customSlots = [];
        const defaultSlots = [];
        for (const [slotIndex, entry] of sheet.cards.entries()) {
            if (entry.card.baseCard.back) {
                customBacks.add(entry);
                customSlots.push(slotIndex);
                continue;
            }
            defaultSlots.push(slotIndex);
        }
        return { customBacks, customSlots, defaultSlots };
    }

    async printDefaultBacks(document, page, slotIndices) {
        if (!slotIndices.length) return;
        const defaultBack = await this.getDefaultBack(document);
        for (const slotIndex of slotIndices) {
            const mirroredSlot = this.layout.mirroredSlotIndex(slotIndex);
            if (defaultBack) page.drawEmbeddedFace(mirroredSlot, defaultBack);
            progress.increment();
            this.signal?.throwIfAborted();
        }
    }

    async printCustomBacks(page, customBacks, slotIndices) {
        if (!customBacks.length) return;
        let index = 0;
        const options = { width: this.renderer.renderWidth };
        for await (const { cardCanvas } of customBacks.cardOutputs(options)) {
            const mirroredSlot = this.layout.mirroredSlotIndex(slotIndices[index++]);
            await this.printFace(page, mirroredSlot, cardCanvas);
        }
    }

    async printBackSheet(document, page, sheet) {
        const { customBacks, customSlots, defaultSlots } = this.partitionBackSlots(sheet);
        await this.printDefaultBacks(document, page, defaultSlots);
        await this.printCustomBacks(page, customBacks, customSlots);
        if (this.showCropMarks) page.drawCropMarks();
    }

    async printFace(page, slotIndex, cardCanvas) {
        await page.drawFace(slotIndex, this.renderer.render(cardCanvas));
        progress.increment();
        this.signal?.throwIfAborted();
    }

    get faceCount() {
        return this.sheets.reduce((total, sheet) => {
            return total + sheet.front.length + sheet.back.length;
        }, 0);
    }

    getOutputCount() {
        return this.faceCount + 1;
    }
}

addNativeExporter({
    id: PRINT_PDF_EXPORTER_ID,
    label: 'Printable PDF',
    folder: 'print',
    description: 'Lays out the set\'s cards at their real size on printable pages.',
    version: '1.0.0',
    form,
    ExporterClass: PrintPdfExporter
});
