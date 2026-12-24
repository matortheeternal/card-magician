import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupNotices } from './groupNotices.js';

const PERMISSION = 'Permission is hereby granted, free of charge, to any person\n'
    + 'obtaining a copy of this software, subject to the following conditions.';

function notice(name, license, text) {
    return { name, version: '1.0.0', license, files: [{ name: 'LICENSE', text }] };
}

test('shares one license text between packages with other titles and copyrights', () => {
    const rewrapped = PERMISSION.replace('\n', ' ');
    const groups = groupNotices([
        notice('a', 'MIT', `MIT License\n\nCopyright (c) 2020 A\n\n${PERMISSION}`),
        notice('b', 'MIT', '(The MIT License)\n\nCopyright (c) 2021 B\n'
            + `All rights reserved.\n\n${rewrapped}`)
    ]);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].license, 'MIT');
    assert.equal(groups[0].text, PERMISSION);
    assert.deepEqual(groups[0].packages.map(pkg => pkg.copyrights), [
        ['Copyright (c) 2020 A'],
        ['Copyright (c) 2021 B', 'All rights reserved.']
    ]);
});

test('labels the files of a dual-licensed package by their own titles', () => {
    const [group] = groupNotices([notice(
        'c', '(MPL-2.0 OR Apache-2.0)', `   Apache License\n\n${PERMISSION}`
    )]);
    assert.equal(group.license, 'Apache License');
});
