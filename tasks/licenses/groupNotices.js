const LINE_BREAK = /\r?\n/;
const WHITESPACE = /\s+/g;
const COPYRIGHT_LINE = /^\s*(copyright\b|\(c\)|©|all rights reserved)/i;
const TITLE_LENGTH = 40;
const LICENSE_EXPRESSION = / (OR|AND) /;

function isPreamble(line) {
    return !line.trim() || COPYRIGHT_LINE.test(line) || line.trim().length < TITLE_LENGTH;
}

function splitNotice(text) {
    const lines = text.split(LINE_BREAK);
    const start = lines.findIndex(line => !isPreamble(line));
    const preamble = start === -1 ? lines : lines.slice(0, start);
    const titles = preamble.filter(line => line.trim() && !COPYRIGHT_LINE.test(line));
    return {
        title: titles[0]?.trim(),
        copyrights: preamble
            .filter(line => COPYRIGHT_LINE.test(line))
            .map(line => line.trim()),
        body: start === -1 ? '' : lines.slice(start).join('\n').trim()
    };
}

function bodyKey(body) {
    return body.replace(WHITESPACE, ' ').toLowerCase();
}

function mostCommon(values) {
    const counts = new Map();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0][0];
}

function groupLabel(license, title) {
    return LICENSE_EXPRESSION.test(license) && title ? title : license;
}

function addToGroup(groups, notice, file) {
    const { title, copyrights, body } = splitNotice(file.text);
    const text = body || file.text.trim();
    const key = bodyKey(text);
    if (!groups.has(key)) groups.set(key, { text, licenses: [], packages: [] });
    const group = groups.get(key);
    group.licenses.push(groupLabel(notice.license, title));
    group.packages.push({ name: notice.name, version: notice.version, copyrights });
}

function finishGroup({ text, licenses, packages }) {
    return { license: mostCommon(licenses), text, packages };
}

export function groupNotices(notices) {
    const groups = new Map();
    const files = notices.flatMap(notice => notice.files.map(file => ({ notice, file })));
    for (const { notice, file } of files) addToGroup(groups, notice, file);
    return [...groups.values()].map(finishGroup)
        .sort((a, b) => b.packages.length - a.packages.length
            || a.license.localeCompare(b.license));
}
