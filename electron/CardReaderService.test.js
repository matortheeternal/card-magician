import assert from 'node:assert/strict';
import test from 'node:test';
import CardReaderService from './CardReaderService.js';

function fakeLoader() {
    const loaded = [];
    const load = async options => {
        const reader = {
            options,
            disposed: false,
            read: async (imagePath, readOptions) => ({
                image: imagePath, models: options.models, readOptions
            }),
            dispose: async () => { reader.disposed = true; }
        };
        loaded.push(reader);
        return reader;
    };
    return { loaded, load };
}

test('reads with the models it was opened with, and cuts out the art', async () => {
    const { loaded, load } = fakeLoader();
    const service = new CardReaderService('/cache', load);
    await service.open('/models');
    const record = await service.read('/cards/bear.png');
    assert.deepEqual(record, {
        image: '/cards/bear.png', models: '/models', readOptions: { art: true }
    });
    assert.deepEqual(loaded[0].options, { models: '/models', cacheDir: '/cache' });
});

test('downloads to the cache when no model folder is given', async () => {
    const { loaded, load } = fakeLoader();
    const service = new CardReaderService('/cache', load);
    await service.open('');
    assert.deepEqual(loaded[0].options, { models: undefined, cacheDir: '/cache' });
});

test('releases the previous reader when opened again or closed', async () => {
    const { loaded, load } = fakeLoader();
    const service = new CardReaderService('/cache', load);
    await service.open('/first');
    await service.open('/second');
    assert.equal(loaded[0].disposed, true);
    await service.close();
    assert.equal(loaded[1].disposed, true);
    assert.throws(() => service.read('/cards/bear.png'), /not open/);
});
