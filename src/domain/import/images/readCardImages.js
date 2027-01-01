import platform from '../../../shared/platformAdapter.js';
import * as progress from '../../../ui/systems/progressSystem.js';
import { placeImages } from './importedImages.js';
import { mtgrrPreferences } from './mtgrrPreferences.js';

const L = localize('import-images');

async function mtgrrSettings() {
    await mtgrrPreferences.ready();
    const { executable, provider } = mtgrrPreferences;
    if (!executable) throw new Error(L`Locate mtgrr in its settings to import cards.`);
    return { executable, provider };
}

async function collectRecords(count) {
    const records = [];
    for (;;) {
        const record = await platform.cardReaderNext();
        if (!record) return records;
        records.push(record);
        progress.setOperation(L`Read ${records.length} of ${count} images`);
        progress.increment();
    }
}

async function readRecords(imagePaths) {
    const { executable, provider } = await mtgrrSettings();
    progress.setStatus(L`Reading card images`);
    progress.setOperation(L`Starting mtgrr`);
    progress.setMax(imagePaths.length);
    await platform.cardReaderStart(executable, imagePaths, { provider });
    try {
        return await collectRecords(imagePaths.length);
    } finally {
        await platform.cardReaderClose();
    }
}

export async function readCardImages(importer, imagePaths) {
    const records = await readRecords(imagePaths);
    const { cards: cardDataList, summary } = importer.mapRecords(records);
    const cards = [];
    for (const { images, ...cardData } of cardDataList)
        cards.push(importer.buildCard(await placeImages(cardData, images)));
    return { cards, summary, formatSummary: () => importer.formatSummary(summary) };
}
