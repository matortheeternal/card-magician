import { test } from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { compressNotices } from './compressNotices.js';

test('moves the license texts into one compressed blob, in package order', () => {
    const { packages, licenses } = compressNotices([
        { name: 'a', version: '1.0.0', copyrights: [], text: 'A license' },
        { name: 'b', version: '2.0.0', copyrights: ['(c) B'], text: 'B license' }
    ]);
    assert.deepEqual(packages, [
        { name: 'a', version: '1.0.0', copyrights: [] },
        { name: 'b', version: '2.0.0', copyrights: ['(c) B'] }
    ]);
    const texts = zlib.inflateRawSync(Buffer.from(licenses, 'base64')).toString();
    assert.deepEqual(JSON.parse(texts), ['A license', 'B license']);
});
