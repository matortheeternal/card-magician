import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const WINDOWS_RESERVED_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;
const TRAILING_DOT_OR_SPACE = /[. ]$/;
const UNSAFE_CHARS = /[<>:"|?*\x00-\x1f\x7f]/;

function checkSegment(segment, fullPath, issues) {
    if (WINDOWS_RESERVED_NAME.test(segment))
        issues.push(`Windows reserved name "${segment}" in ${fullPath}`);
    if (TRAILING_DOT_OR_SPACE.test(segment))
        issues.push(`Trailing dot or space in "${segment}" in ${fullPath}`);
    if (UNSAFE_CHARS.test(segment))
        issues.push(`Cross-platform unsafe character in "${segment}" in ${fullPath}`);
}

function checkDirectoryCasing(segments, fullPath, seenDirs, issues) {
    let prefix = '';
    for (let i = 0; i < segments.length - 1; i++) {
        prefix = prefix ? `${prefix}/${segments[i]}` : segments[i];
        const lower = prefix.toLowerCase();
        const existing = seenDirs.get(lower);
        if (existing && existing !== prefix) {
            issues.push(`Case-conflicting directory "${prefix}" vs "${existing}"`
                + ` (from ${fullPath})`);
            break;
        }
        seenDirs.set(lower, prefix);
    }
}

export function findPathIssues(paths) {
    const issues = [];
    const seenFiles = new Map();
    const seenDirs = new Map();

    for (const rawPath of paths) {
        const normalized = rawPath.replaceAll('\\', '/');
        const lower = normalized.toLowerCase();
        const existing = seenFiles.get(lower);
        if (existing && existing !== normalized)
            issues.push(`Case-conflicting path "${normalized}" vs "${existing}"`);
        seenFiles.set(lower, normalized);

        const segments = normalized.split('/');
        for (const segment of segments)
            checkSegment(segment, normalized, issues);
        checkDirectoryCasing(segments, normalized, seenDirs, issues);
    }

    return issues;
}

function listWorkspaceFiles() {
    const output = execFileSync(
        'git',
        ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
        { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
    );
    return output
        .split('\0')
        .filter(filePath => filePath.length > 0 && fs.existsSync(filePath));
}

function main() {
    const issues = findPathIssues(listWorkspaceFiles());
    if (issues.length === 0) return;
    for (const issue of issues)
        console.error(`path-check: ${issue}`);
    process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href)
    main();
