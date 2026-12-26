import { importCard } from '../../domain/import/mse/importMse.js';
import { importerForStylesheet } from '../../domain/import/mse/cardImporterRegistry.js';

export async function importStyled(stylesheet, fields = {}, styling = {}, adapter = {}) {
    const failures = [];
    const { expectedVersion } = importerForStylesheet(stylesheet);
    const mseCard = {
        name: 'Test', stylesheet, stylesheet_version: expectedVersion,
        has_styling: 'true', styling_data: styling, ...fields
    };
    const card = await importCard({ stylesheet: 'm15-altered' }, mseCard, adapter,
                                  error => failures.push(error.message));
    expect(failures).toEqual([]);
    return card;
}

export async function importFront(...args) {
    return (await importStyled(...args)).front;
}
