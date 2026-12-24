import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyrightLines } from './copyrightLines.js';

const PERMISSION = 'Permission is hereby granted, free of charge, to any person\n'
    + 'obtaining a copy of this software, subject to the following conditions.\n'
    + 'Copyright holders are not liable for anything.';

test('reads the copyright lines above the license text', () => {
    const text = `(The MIT License)\n\nCopyright (c) 2021 B\n© 2022 C\n\n${PERMISSION}`;
    assert.deepEqual(copyrightLines(text), ['Copyright (c) 2021 B', '© 2022 C']);
});

test('ignores lines in the license text that start with "copyright"', () => {
    assert.deepEqual(copyrightLines(`MIT License\n\n${PERMISSION}`), []);
});
