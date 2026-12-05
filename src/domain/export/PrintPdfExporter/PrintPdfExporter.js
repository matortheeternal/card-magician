import CardSheetPair from '../CardSheetExporter/CardSheetPair.js';
import { addNativeExporter } from '../exporterManager.js';
import PrintGeometry from '../print/PrintGeometry.js';
import PrintFaceRenderer from '../print/PrintFaceRenderer.js';
import {
    bleedStrategyOptions,
    createBleedStrategy
} from '../print/bleed/bleedStrategies.js';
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
            type: 'switch',
            default: true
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

    get sheetConfig() {
        return {
            backFaceMode: 'adjacent',
            columns: this.layout.columns,
            rows: this.layout.rows,
            gap: 0,
            leaveLastEmpty: false
        };
    }

    get activeSheet() {
        return this.sheets.at(-1);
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

    async *produce() {
        const document = await PrintDocument.create(this.layout);
        for (const [index, sheet] of this.sheets.entries()) {
            progress.setOperation(L`Printing page ${index + 1} of ${this.sheets.length}`);
            await this.printSheet(document.addPage(), sheet.front);
        }
        yield { filePath: PRINT_PDF_FILE_NAME, artifact: document };
    }

    async printSheet(page, sheet) {
        let slotIndex = 0;
        const options = { width: this.renderer.renderWidth };
        for await (const { cardCanvas } of sheet.cardOutputs(options))
            await this.printFace(page, slotIndex++, cardCanvas);
        if (this.config.cropMarks) page.drawCropMarks();
    }

    async printFace(page, slotIndex, cardCanvas) {
        await page.drawFace(slotIndex, this.renderer.render(cardCanvas));
        progress.increment();
        this.signal?.throwIfAborted();
    }

    get faceCount() {
        return this.sheets.reduce((total, sheet) => total + sheet.front.length, 0);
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
