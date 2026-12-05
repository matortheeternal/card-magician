import platform from '../../../shared/platformAdapter.js';
import { registerAction } from '../../../ui/systems/actionSystem.js';
import { getExporter, runExport } from '../exporterManager.js';
import { PRINT_PDF_EXPORTER_ID, PRINT_PDF_FILE_NAME } from './PrintPdfExporter.js';

const L = localize('print-project');

async function printedFilePath() {
    const { folder } = getExporter(PRINT_PDF_EXPORTER_ID);
    return platform.getJoinedPath(
        activeProject.folderPath, 'dist', folder, PRINT_PDF_FILE_NAME
    );
}

registerAction('print-project', async () => {
    if (!activeProject.cards.length) {
        await dialog.alert(L`This project has no cards to print.`);
        return;
    }
    if (!await runExport(PRINT_PDF_EXPORTER_ID)) return;
    await platform.sysopen(await printedFilePath());
});
