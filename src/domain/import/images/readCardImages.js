import platform from '../../../shared/platformAdapter.js';
import * as progress from '../../../ui/systems/progressSystem.js';

const L = localize('import-images');

async function readImage(imagePath) {
    try {
        return await platform.cardReaderRead(imagePath);
    } catch (error) {
        log('user').warn('Could not read card image', imagePath, error);
        return { image: imagePath, error: error.message };
    }
}

async function readImages(imagePaths) {
    progress.setStatus(L`Reading card images`);
    const records = [];
    for (const [index, imagePath] of imagePaths.entries()) {
        progress.setOperation(L`Reading ${index + 1} of ${imagePaths.length} images`);
        records.push(await readImage(imagePath));
        progress.increment();
    }
    return records;
}

async function readRecords(importer, imagePaths) {
    const models = importer.getModelFolder();
    const operation = models ? L`Loading models from ${models}` : L`Loading models`;
    progress.setStatus(L`Loading card reader models`);
    progress.setOperation(operation);
    progress.setMax(imagePaths.length);
    await platform.cardReaderOpen(models);
    try {
        return await readImages(imagePaths);
    } finally {
        await platform.cardReaderClose();
    }
}

export async function readCardImages(importer, imagePaths) {
    const records = await readRecords(importer, imagePaths);
    const { cards: cardDataList, summary } = importer.mapRecords(records);
    const cards = cardDataList.map(cardData => importer.buildCard(cardData));
    return { cards, summary, formatSummary: () => importer.formatSummary(summary) };
}
