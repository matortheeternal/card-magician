import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPathIssues } from './checkPaths.js';

test('accepts distinct cross-platform safe paths', () => {
    const issues = findPathIssues([
        'extensions/cardparts/magic/M15/Color/src/ColoredAssetStrategy.js',
        'extensions/cardparts/magic/M15/Color/src/coloredAsset.js',
        'extensions/cardparts/magic/M15/Color/module.json'
    ]);
    assert.deepEqual(issues, []);
});

test('detects case-conflicting file paths', () => {
    const issues = findPathIssues([
        'extensions/cardparts/magic/M15/Color/src/ColoredAsset.js',
        'extensions/cardparts/magic/M15/Color/src/coloredAsset.js'
    ]);
    assert.equal(issues.length, 1);
    assert.match(issues[0], /Case-conflicting path/);
});

test('detects case-conflicting directory names', () => {
    const issues = findPathIssues([
        'extensions/Color/src/a.js',
        'extensions/color/src/b.js'
    ]);
    assert.equal(issues.length, 1);
    assert.match(issues[0], /Case-conflicting directory/);
});

test('detects Windows reserved names, trailing dots/spaces, and unsafe chars', () => {
    const issues = findPathIssues([
        'src/CON.js',
        'src/trailing.',
        'src/trailing ',
        'src/bad:name.js'
    ]);
    assert.equal(issues.length, 4);
});
