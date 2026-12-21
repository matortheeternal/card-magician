import assert from 'node:assert/strict';
import test from 'node:test';
import CardReaderService from './CardReaderService.js';

function fakeLoader() {
    const loaded = [];
    const load = async options => {
        const reader = {
            options,
            disposed: false,
            read: async (imagePath, readOptions) => ({ image: imagePath, readOptions }),
            dispose: async () => { reader.disposed = true; }
        };
        loaded.push(reader);
        return reader;
    };
    return { loaded, load };
}

test('loads the models into its cache and cuts out the art', async () => {
    const { loaded, load } = fakeLoader();
    const service = new CardReaderService(load);
    await service.open('/cache');
    const record = await service.read('/cards/bear.png');
    assert.deepEqual(record, { image: '/cards/bear.png', readOptions: { art: true } });
    assert.deepEqual(loaded[0].options, { cacheDir: '/cache' });
});

test('releases the previous reader when opened again or closed', async () => {
    const { loaded, load } = fakeLoader();
    const service = new CardReaderService(load);
    await service.open('/cache');
    await service.open('/cache');
    assert.equal(loaded[0].disposed, true);
    await service.close();
    assert.equal(loaded[1].disposed, true);
    assert.throws(() => service.read('/cards/bear.png'), /not open/);
});
