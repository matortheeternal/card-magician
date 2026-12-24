import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createPackageNotice } from './packageNotice.js';

function makePackage(manifest, files) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cm-notice-'));
    for (const [name, text] of Object.entries(files))
        fs.writeFileSync(path.join(dir, name), text);
    return { dir, manifest };
}

test('uses the license and notice files a package ships', () => {
    const pkg = makePackage({ name: 'a', version: '1.0.0', license: 'Apache-2.0' }, {
        'LICENSE': 'license text',
        'NOTICE': 'notice text',
        'README.md': '# a\n## License\nApache'
    });
    const notice = createPackageNotice(pkg);
    assert.deepEqual(notice.files, [
        { name: 'LICENSE', text: 'license text' },
        { name: 'NOTICE', text: 'notice text' }
    ]);
});

test('falls back to the readme license section and the standard text', () => {
    const pkg = makePackage({ name: 'b', version: '2.0.0', license: 'MIT' }, {
        'README.md': '# b\n## Licensing\nBundles libfoo.\n## Usage\nignored'
    });
    const [readme, standard] = createPackageNotice(pkg).files;
    assert.deepEqual(readme, {
        name: 'README.md (license section)', text: '## Licensing\nBundles libfoo.'
    });
    assert.equal(standard.name, 'MIT (standard text)');
    assert.match(standard.text, /^MIT License/);
});

test('fails when a package has no license file and no matching template', () => {
    const pkg = makePackage({ name: 'c', version: '3.0.0', license: 'Unknown-1.0' }, {});
    assert.throws(() => createPackageNotice(pkg), /c@3\.0\.0 has no license file/);
});
