import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { bundledPackageDirs } from './bundledPackages.js';

test('finds the packages that bundle inputs come from', () => {
    const metafile = { inputs: {
        'src/startup.js': {},
        'node_modules/lit-html/lit-html.js': {},
        'node_modules/lit-html/directives/repeat.js': {},
        'node_modules/@shoelace-style/shoelace/dist/shoelace.js': {},
        'node_modules/a/node_modules/b/index.js': {},
        'node_modules\\c\\index.js': {}
    } };
    const dirs = bundledPackageDirs(metafile, '/root');
    assert.deepEqual(dirs, [
        'node_modules/lit-html',
        'node_modules/@shoelace-style/shoelace',
        'node_modules/a/node_modules/b',
        'node_modules/c'
    ].map(dir => path.resolve('/root', dir)));
});
